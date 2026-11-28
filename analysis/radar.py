"""Second opinion from radar: does Copernicus Sentinel-1 see each Sentinel-2 change too, and when did it happen?

Radar works in the dark and through cloud, and a Sentinel-1 satellite passes on the same track every 6 days.
A felled patch scatters less of the cross-polarised (VH) signal than standing forest. For every change found
by scan_s2.py this script follows the patch's VH brightness, relative to the unchanged forest around it, over
every pass since June 2025, and finds the date at which it dropped.

Data: Sentinel-1 RTC (terrain-corrected backscatter, 10 m) on Microsoft Planetary Computer, read in place
with an anonymous token. No account.

Usage: python radar.py out/<name> [--top N]
Writes out/<name>/changes_radar.json ({finding id: result}) and out/<name>/radar/<id>.png.
"""
import argparse
import json
import os
import time
import warnings
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime
from pathlib import Path

import numpy as np
import requests
from PIL import Image, ImageDraw
from rasterio import features
from rasterio.enums import Resampling
from rasterio.transform import from_origin
from shapely.geometry import box, shape
from shapely.ops import transform as shp_transform

from scan_s2 import RES, WC_TREE, read, to_ll, to_m, worldcover

warnings.filterwarnings("ignore")
os.environ.update(GDAL_HTTP_TIMEOUT="45", GDAL_HTTP_CONNECTTIMEOUT="15")     # a stuck read must not hang the run
os.environ.pop("CPL_VSIL_CURL_ALLOWED_EXTENSIONS", None)   # signed URLs end in a query string, not .tif

STAC = "https://planetarycomputer.microsoft.com/api/stac/v1/search"
TOKEN = "https://planetarycomputer.microsoft.com/api/sas/v1/token/sentinel-1-rtc"
SINCE, UNTIL = "2025-06-01", "2026-11-30"
PADS_M = (500, 1500)        # surrounding forest used as the reference; the wider one where forest is scarce
KEEP_OUT_M = 40             # reference forest stays this far from any flagged patch
# Set on the control test (control.py): 60 patches of standing forest that the scan did not flag. With these
# two limits none of the 60 is "confirmed", and 46 of the 55 clear, declared fellings are. (Chosen on the same
# data they are reported on, so expect a little worse on new ground.)
MIN_STEP_DB = -0.5          # a lasting drop of at least this much against the surrounding forest
MIN_Z = 8.0                 # ... and at least this many standard errors
# Before the change the patch must be about as bright as the forest around it. Checked against verdicts.py:
# all 101 declared fellings sat within 0.5 dB of forest level; 18 of the 19 farm fields were more than 1 dB below.
WAS_FOREST_DB = -1.0
NEAR_Z = 2.0                # splits within this many standard errors of the best one bound the date
MIN_SIDE = 24               # passes needed on each side of the step (about six weeks on four tracks)
DATE_MIN_HA = 0.5           # smaller patches are too noisy in radar to put a date on

failed = []                 # read errors, reported at the end
_token = {"value": None, "until": 0.0}


def token():
    """The anonymous read token. The service hands out a shared one that may have only minutes left, so go by
    the expiry it states, not by when we asked."""
    if time.time() > _token["until"]:
        r = requests.get(TOKEN, timeout=60).json()
        expiry = datetime.fromisoformat(r["msft:expiry"].replace("Z", "+00:00")).timestamp()
        _token.update(value=r["token"], until=expiry - 90)
    return _token["value"]


def passes(bbox_ll, since=SINCE, until=UNTIL):
    """Every Sentinel-1 pass over bbox between since and until: (date, track, vh href, footprint)."""
    body = {"collections": ["sentinel-1-rtc"], "bbox": bbox_ll, "limit": 250,
            "datetime": f"{since}T00:00:00Z/{until}T23:59:59Z"}
    out = []
    while True:
        r = requests.post(STAC, json=body, timeout=120)
        r.raise_for_status()
        page = r.json()
        for it in page["features"]:
            p = it["properties"]
            out.append(dict(date=p["datetime"][:10], track=p["sat:relative_orbit"], href=it["assets"]["vh"]["href"],
                            geom=shape(it["geometry"])))
        nxt = next((l for l in page.get("links", []) if l["rel"] == "next"), None)
        if not nxt:
            return sorted(out, key=lambda s: s["date"])
        body = nxt["body"]


def series(poly_m, others_m, all_passes, pool):
    """[(date, track, patch minus surrounding forest in dB)] for one patch."""
    x0, y0, x1, y1 = poly_m.bounds
    for pad in PADS_M:
        bounds = tuple(np.round(np.array([x0 - pad, y0 - pad, x1 + pad, y1 + pad]) / RES) * RES)
        hw = (int((bounds[3] - bounds[1]) / RES), int((bounds[2] - bounds[0]) / RES))
        tf = from_origin(bounds[0], bounds[3], RES, RES)
        patch = features.geometry_mask([poly_m], hw, tf, invert=True)
        near = [o.buffer(KEEP_OUT_M) for o in others_m if o.intersects(box(*bounds))]
        ref = (worldcover(bounds, hw) == WC_TREE) & features.geometry_mask(near, hw, tf, invert=False)
        if ref.sum() >= 200:
            break
    if patch.sum() < 5 or ref.sum() < 200:
        return []
    area_ll = shp_transform(to_ll, box(*bounds))
    mine = [p for p in all_passes if p["geom"].contains(area_ll)]

    def one(p):
        try:
            x = read(f"{p['href']}?{token()}", bounds, hw, Resampling.bilinear)
        except Exception as e:
            failed.append(repr(e))
            return None
        ok = x > 0
        if ok[patch].mean() < 0.9 or ok[ref].mean() < 0.9:
            return None
        return (p["date"], p["track"], float(10 * np.log10(x[patch & ok].mean()) - 10 * np.log10(x[ref & ok].mean())))

    return [r for r in pool.map(one, mine) if r]


def step(obs):
    """Biggest lasting drop in the series: where the mean before and the mean after differ most.
    Each track is first shifted to its own early-series level, because viewing angle differs by track."""
    by_track = {}
    for d, t, v in obs:
        by_track.setdefault(t, []).append(v)
    base = {t: float(np.median(v[:12])) for t, v in by_track.items()}
    pts = sorted((d, v - base[t]) for d, t, v in obs)
    vals = np.array([v for _, v in pts])
    level = float(np.mean(list(base.values())))      # the patch against the forest around it, before any change
    splits = []
    for k in range(MIN_SIDE, len(vals) - MIN_SIDE + 1):
        a, b = vals[:k], vals[k:]
        se = np.sqrt(a.var(ddof=1) / len(a) + b.var(ddof=1) / len(b))
        splits.append((float((b.mean() - a.mean()) / (se + 1e-9)), k, float(b.mean() - a.mean())))
    z, k, drop = min(splits)
    # The date is no sharper than the splits that explain the series almost as well as the best one.
    near = [kk for zz, kk, _ in splits if zz <= z + NEAR_Z]
    return pts, dict(z=z, stepDb=drop, lastBefore=pts[min(near) - 1][0], firstAfter=pts[max(near)][0], levelDb=level)


def plot(pts, best, path, w=520, h=150):
    """The patch's radar brightness against its surroundings over time, with the detected drop marked."""
    im = Image.new("RGB", (w, h), "white")
    d = ImageDraw.Draw(im)
    t0, t1 = date.fromisoformat(SINCE).toordinal(), date.fromisoformat(UNTIL).toordinal()
    lo, hi = -5.0, 2.0
    X = lambda s: 40 + (date.fromisoformat(s).toordinal() - t0) / (t1 - t0) * (w - 50)
    Y = lambda v: 12 + (hi - max(lo, min(hi, v))) / (hi - lo) * (h - 34)
    for v in (-4, -2, 0, 2):
        d.line([(40, Y(v)), (w - 10, Y(v))], fill=(200, 205, 210))
        d.text((4, Y(v) - 6), f"{v:+d} dB", fill=(99, 107, 115))
    for label in ("2025-07-01", "2026-01-01", "2026-07-01"):
        d.line([(X(label), 12), (X(label), h - 22)], fill=(200, 205, 210))
        d.text((X(label) - 20, h - 18), label[:7], fill=(99, 107, 115))
    if best:
        d.rectangle([X(best["lastBefore"]), 12, max(X(best["firstAfter"]), X(best["lastBefore"]) + 2), h - 22], fill=(246, 208, 210))
    for s, v in pts:
        d.ellipse([X(s) - 2, Y(v) - 2, X(s) + 2, Y(v) + 2], fill=(17, 20, 23))
    im.save(path)


def save(root, file, feats):
    out = {f["properties"]["id"]: f["properties"]["radar"] for f in feats if "radar" in f["properties"]}
    (root / file.replace(".geojson", "_radar.json")).write_text(json.dumps(out))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--top", type=int, default=0, help="only the N changes closest to the line")
    ap.add_argument("--file", default="changes.geojson")
    args = ap.parse_args()
    root = Path(args.out)
    fc = json.loads((root / args.file).read_text())
    feats = fc["features"][:args.top] if args.top else fc["features"]
    (root / "radar").mkdir(exist_ok=True)
    polys = [shp_transform(to_m, shape(f["geometry"])) for f in fc["features"]]
    lons = [f["properties"]["lon"] for f in feats]
    lats = [f["properties"]["lat"] for f in feats]
    all_passes = passes([min(lons) - 0.02, min(lats) - 0.01, max(lons) + 0.02, max(lats) + 0.01])
    print(f"{len(feats)} changes, {len(all_passes)} radar passes", flush=True)

    def fetch(n):
        """The patch's series, from disk if it was fetched before: re-analysing costs no downloads."""
        path = root / "radar" / f"{feats[n]['properties']['id']}.json"
        if path.exists():
            return json.loads(path.read_text())
        obs = series(polys[n], polys, all_passes, pool)
        if len(obs) >= 2 * MIN_SIDE:                 # a short series is a failed download: don't keep it
            path.write_text(json.dumps(obs))
        return obs

    with ThreadPoolExecutor(24) as pool, ThreadPoolExecutor(2) as two:      # more than this and the archive refuses reads
        for n, obs in enumerate(two.map(fetch, range(len(feats)))):
            p = feats[n]["properties"]
            if len(obs) < 2 * MIN_SIDE:
                p["radar"] = dict(passes=len(obs), confirmed=None, note="too few usable passes")
                continue
            pts, best = step(obs)
            was_forest = best["levelDb"] >= WAS_FOREST_DB
            ok = was_forest and best["stepDb"] <= MIN_STEP_DB and best["z"] <= -MIN_Z
            dated = ok and p["areaHa"] >= DATE_MIN_HA
            p["radar"] = dict(passes=len(obs), tracks=sorted({t for _, t, _ in obs}), confirmed=bool(ok),
                              wasForest=bool(was_forest), levelDb=round(best["levelDb"], 2),
                              lastPass=max(d for d, _, _ in obs),
                              stepDb=round(best["stepDb"], 2), z=round(best["z"], 1),
                              lastBefore=best["lastBefore"] if dated else None, firstAfter=best["firstAfter"] if dated else None,
                              plot=f"radar/{p['id']}.png")
            plot(pts, best if dated else None, root / "radar" / f"{p['id']}.png")
            print(n, p["id"], p["kind"], p["confidence"], p["areaHa"], "ha ->", p["radar"], flush=True)
            if n % 10 == 0:
                save(root, args.file, feats)
    save(root, args.file, feats)
    if failed:
        print(f"{len(failed)} passes could not be read, e.g. {failed[0][:200]}")


if __name__ == "__main__":
    main()
