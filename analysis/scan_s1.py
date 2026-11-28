"""EXPERIMENT THAT FAILED ITS TEST. NOT USED. See "What failed" in README.md: in a hindcast it missed a
known 3.4 ha felling one and two months after it happened.

Radar-first scan: forest lost near a line since the end of the optical season.

From October to February southern Finland is too dark, cloudy and snowy for Sentinel-2. Sentinel-1 radar keeps
passing on the same track every 6 days. For every ~4 km of line this compares the latest RECENT_N passes with
(a) the passes of late summer and (b) the passes of the same weeks a year ago, and flags forest patches whose
cross-polarised (VH) brightness dropped against both. Needing both rules out freeze-up, wet snow and other
weather that moves the whole landscape or repeats every autumn.

Usage: python scan_s1.py --mission ../frontend/public/mock/mission.json | --land ../frontend/public/mock/land.json
Output: out/<name>/recent.geojson (same properties as changes.geojson, sensor "sentinel-1").
Then date each one: python radar.py out/<name> --file recent.geojson
"""
import argparse
import json
import warnings
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
from pathlib import Path

import numpy as np
from rasterio import features
from rasterio.enums import Resampling
from shapely.geometry import box, mapping, shape
from shapely.ops import transform as shp_transform, unary_union

from radar import passes, token
from scan_s2 import JOIN_M, REACH_M, WC_TREE, grid, load_lines, read, split, to_ll, to_m, worldcover

warnings.filterwarnings("ignore")

RECENT_N = 4                         # latest passes per track: "now"
RECENT_DAYS = 40                     # ... and they must be this fresh
SUMMER = ("-08-15", "-09-30")         # the end of the optical season, of the latest autumn
PER_GROUP = 6                        # passes averaged for the two comparisons
MAX_TRACKS = 4
SMOOTH_PX = 7                        # 70 m mean, to calm radar speckle
# Measured on a known 3.4 ha felling (Kymi - Yllikkala km 13.6, Nov 2025): in its first two months the patch
# was about 1 dB darker than before on three of four tracks, and 0.2 dB on the fourth.
DROP_DB = -0.7                       # drop against the surrounding forest, in both comparisons
MIN_PX = 50                          # 0.5 ha: a fresh felling is too faint in radar to trust anything smaller


def smooth(x, n=SMOOTH_PX):
    """n x n mean."""
    p = np.pad(x, n // 2, mode="edge")
    return sum(p[i:i + x.shape[0], j:j + x.shape[1]] for i in range(n) for j in range(n)) / n ** 2


def pick(dates_hrefs, lo, hi, n):
    """Up to n passes dated lo..hi, the latest ones."""
    return [p for p in dates_hrefs if lo <= p["date"] <= hi][-n:]


def scan_chunk(line_id, line_name, part, km0, all_passes, summer_window, known, pool):
    bounds, hw, tf = grid(part)
    area_ll = shp_transform(to_ll, box(*bounds))
    by_track = {}
    for p in all_passes:
        if p["geom"].contains(area_ll):
            by_track.setdefault(p["track"], []).append(p)
    groups = []
    for track, ps in by_track.items():
        latest = date.fromisoformat(ps[-1]["date"])
        recent = pick(ps, str(latest - timedelta(days=RECENT_DAYS)), str(latest), RECENT_N)
        if len(recent) < 3:
            continue
        first = date.fromisoformat(recent[0]["date"])
        summer = pick(ps, *summer_window, PER_GROUP)
        last_year = pick(ps, str(first - timedelta(days=371)), str(latest - timedelta(days=359)), PER_GROUP)
        if len(summer) >= 3 and len(last_year) >= 3:
            groups.append((track, recent, summer, last_year))
    groups = sorted(groups, key=lambda g: g[1][-1]["date"], reverse=True)[:MAX_TRACKS]
    cover = dict(lineId=line_id, km0=round(km0, 2), km=round(part.length / 1000, 2), tracks=[g[0] for g in groups],
                 recent=sorted({p["date"] for g in groups for p in g[1]}), findings=0)
    if not groups:
        return [], cover

    def mean_db(ps):
        xs = list(pool.map(lambda p: read(f"{p['href']}?{token()}", bounds, hw, Resampling.bilinear), ps))
        x = np.stack(xs).astype(np.float32)
        x[x <= 0] = np.nan
        return 10 * np.log10(np.nanmean(x, 0))

    tree = worldcover(bounds, hw) == WC_TREE
    d_summer, d_year = [], []
    for _, recent, summer, last_year in groups:
        now = mean_db(recent)
        for other, into in ((summer, d_summer), (last_year, d_year)):
            d = now - mean_db(other)
            into.append(smooth(np.nan_to_num(d - np.nanmedian(d[tree]))))     # against the forest around it
    d_summer, d_year = np.mean(d_summer, 0), np.mean(d_year, 0)
    drop = tree & (d_summer <= DROP_DB) & (d_year <= DROP_DB)
    drop = features.sieve(drop.astype(np.uint8), MIN_PX, connectivity=4).astype(bool)

    patches = [shape(g) for g, _ in features.shapes(drop.astype(np.uint8), mask=drop, transform=tf, connectivity=4)]
    joined = unary_union([p.buffer(JOIN_M / 2) for p in patches]) if patches else None
    events = [unary_union([p for p in patches if p.intersects(e)]) for e in getattr(joined, "geoms", [joined] if joined else [])]
    out = []
    for poly in events:
        dist = poly.distance(part)
        if dist > REACH_M:
            continue
        inside = features.geometry_mask([poly], hw, tf, invert=True)
        near = part.interpolate(part.project(poly.centroid))
        lon, lat = to_ll(poly.centroid.x, poly.centroid.y)
        fid = f"s1-{line_id}-{int(km0 * 1000 + part.project(poly.centroid)):07d}"
        out.append(dict(type="Feature", geometry=mapping(shp_transform(to_ll, poly)), properties=dict(
            id=fid, lineId=line_id, lineName=line_name, sensor="sentinel-1", kind="felling",
            confidence="possible", lon=round(lon, 6), lat=round(lat, 6),
            lineKm=round(km0 + part.project(poly.centroid) / 1000, 2), distanceM=round(dist),
            areaHa=round(poly.area / 10000, 2),
            nearestLon=round(to_ll(near.x, near.y)[0], 6), nearestLat=round(to_ll(near.x, near.y)[1], 6),
            dropVsSummerDb=round(float(np.nanmean(d_summer[inside])), 2),
            dropVsLastYearDb=round(float(np.nanmean(d_year[inside])), 2),
            alsoOptical=any(poly.intersects(k) for k in known),
            before=[summer_window[1]], after=cover["recent"][-1:], tracks=cover["tracks"])))
    cover["findings"] = len(out)
    return out, cover


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--mission")
    ap.add_argument("--land")
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--asof", default=str(date.today()), help="pretend it is this day (YYYY-MM-DD): a hindcast")
    ap.add_argument("--out", default="recent.geojson")
    args = ap.parse_args()
    lines, name = load_lines(args)
    out_dir = Path(__file__).parent / "out" / name
    out_dir.mkdir(parents=True, exist_ok=True)
    geoms, bbox, jobs = split(lines)
    asof = date.fromisoformat(args.asof)
    year = asof.year if asof.month >= 10 else asof.year - 1
    summer_window = (f"{year}{SUMMER[0]}", f"{year}{SUMMER[1]}")
    all_passes = passes(bbox, str(asof - timedelta(days=480)), args.asof)
    optical = out_dir / "changes.geojson"
    known = [shp_transform(to_m, shape(f["geometry"])) for f in json.loads(optical.read_text())["features"]] if optical.exists() else []
    print(f"{len(jobs)} stretches, {len(all_passes)} radar passes, latest {all_passes[-1]['date']}", flush=True)

    findings, coverage = [], []
    with ThreadPoolExecutor(args.workers) as chunks, ThreadPoolExecutor(args.workers * 6) as pool:
        futs = [chunks.submit(scan_chunk, *j, all_passes, summer_window, known, pool) for j in jobs]
        for n, f in enumerate(futs, 1):
            try:
                fs, cover = f.result()
            except Exception as e:
                fs, cover = [], dict(lineId=jobs[n - 1][0], km0=round(jobs[n - 1][3], 2), error=repr(e))
            findings += fs
            coverage.append(cover)
            print(f"{n}/{len(jobs)} {cover.get('lineId')} km {cover.get('km0')}: {len(fs)} drops, tracks {cover.get('tracks')}, "
                  f"latest {(cover.get('recent') or ['-'])[-1]} {cover.get('error', '')}", flush=True)
    findings.sort(key=lambda f: (f["properties"]["distanceM"], -f["properties"]["areaHa"]))
    (out_dir / args.out).write_text(json.dumps(dict(type="FeatureCollection", features=findings)))
    (out_dir / "coverage_s1.json").write_text(json.dumps(dict(
        asof=args.asof, scannedKm=round(sum(c.get("km", 0) for c in coverage if c.get("tracks")), 1), summer=summer_window,
        chunks=coverage), indent=1))
    new = sum(1 for f in findings if not f["properties"]["alsoOptical"])
    print(f"{len(findings)} radar drops within {REACH_M} m, {new} of them not in the optical scan")


if __name__ == "__main__":
    main()
