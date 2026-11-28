"""Sentinel-2 change scan along power-line corridors: where did forest or ground cover disappear near a line?

For every ~4 km of line it builds a cloud-free summer picture of last year and of this year from Copernicus
Sentinel-2 (10 m pixels, free, read in place from the public Earth Search archive, no account), and flags
patches where vegetation was lost between the two within REACH_M of the line.

What it can and cannot see: felling, clearing and large earthworks of 0.1 ha or more. Never a single machine,
a person or a small structure. That is the drone's job.

Usage:
    python scan_s2.py --mission ../frontend/public/mock/mission.json     # the 20 km mission stretch
    python scan_s2.py --land ../frontend/public/mock/land.json           # every line in the console
Output: out/<name>/changes.geojson, out/<name>/chips/<id>.png, out/<name>/coverage.json
"""
import argparse
import json
import os
import warnings
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timezone
from pathlib import Path

import numpy as np
import rasterio
import requests
from PIL import Image, ImageDraw
from pyproj import Transformer
from rasterio import features
from rasterio.enums import Resampling
from rasterio.transform import from_origin
from rasterio.vrt import WarpedVRT
from shapely.geometry import LineString, box, mapping, shape
from shapely.ops import substring, transform as shp_transform, unary_union

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", AWS_NO_SIGN_REQUEST="YES", GDAL_HTTP_MAX_RETRY="5",
                  GDAL_HTTP_RETRY_DELAY="2", VSI_CACHE="TRUE", GDAL_HTTP_MULTIPLEX="YES",
                  CPL_VSIL_CURL_ALLOWED_EXTENSIONS=".tif")

warnings.filterwarnings("ignore", category=DeprecationWarning)

STAC = "https://earth-search.aws.element84.com/v1/search"
CRS = "EPSG:3067"                     # ETRS-TM35FIN, metres, one grid for all of Finland
RES = 10
CHUNK_M = 4000                        # length of line handled at once
PAD_M = 400                           # how far to each side the pictures reach
REACH_M = 100                         # a change counts if it comes this close to the line
MIN_PX = 10                           # 0.1 ha
JOIN_M = 30                           # patches closer than this are one event
MAX_PAIRS = 3                         # scene pairs combined (median)
MAX_TRIED = 10                        # scenes checked for cloud per summer and stretch, least cloudy first
MAX_DOY_GAP = 16                      # a pair is last year's and this year's scene at most this many days apart
MIN_CLEAR = 0.97                      # share of the corridor that must be clear in a scene
SCL_BAD = [0, 1, 2, 3, 8, 9, 10, 11]  # nodata, saturated, dark, cloud shadow, cloud, cirrus, snow
BEFORE = "2025-06-01T00:00:00Z/2025-09-30T23:59:59Z"   # leaves on, no snow
AFTER = "2026-06-01T00:00:00Z/2026-09-30T23:59:59Z"
WORLDCOVER = ("https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/"
              "ESA_WorldCover_10m_2021_v200_N{lat:02d}E{lon:03d}_Map.tif")
WC_TREE, WC_SKIP = 10, (40, 50, 80)   # tree cover; cropland, built-up and water are never flagged

# Thresholds, set by looking at the chips of the mission stretch (see README).
FOREST_NDVI = 0.70                    # "was closed vegetation last summer"
FOREST_SWIR = 0.12                    # ... and dark in short-wave infrared, i.e. tree canopy, not a crop
LOSS_DNBR = 0.20                      # drop in the burn/clearing index NBR, after removing the stretch-wide shift
LOSS_NDVI_AFTER = 0.72                # and no longer closed vegetation this summer
GROUND_NDVI = 0.50                    # open ground that was green last summer ...
GROUND_DROP, GROUND_AFTER = 0.25, 0.45  # ... and is bare now: digging, tracks, a new clearing

to_m = Transformer.from_crs("EPSG:4326", CRS, always_xy=True).transform
to_ll = Transformer.from_crs(CRS, "EPSG:4326", always_xy=True).transform


def search(bbox_ll, dates):
    """All Sentinel-2 L2A scenes over bbox in the date range, least cloudy first."""
    body = {"collections": ["sentinel-2-l2a"], "bbox": bbox_ll, "datetime": dates, "limit": 200,
            "query": {"eo:cloud_cover": {"lt": 60}}}
    items = []
    while True:
        r = requests.post(STAC, json=body, timeout=120)
        r.raise_for_status()
        page = r.json()
        items += page["features"]
        nxt = next((l for l in page.get("links", []) if l["rel"] == "next"), None)
        if not nxt:
            break
        body = nxt["body"]
    out = []
    for it in items:
        p, a = it["properties"], it["assets"]
        out.append(dict(id=it["id"], date=p["datetime"][:10], cloud=p["eo:cloud_cover"],
                        geom=shp_transform(to_m, shape(it["geometry"])),
                        # Earth Search marks whether the +1000 offset of newer processing is already removed
                        offset=0 if p.get("earthsearch:boa_offset_applied") else 1000,
                        href={k: a[k]["href"] for k in ("red", "nir", "swir22", "scl", "visual")}))
    out.sort(key=lambda s: s["cloud"])
    return out


def read(href, bounds, shape_hw, resampling, band=1):
    """A remote raster resampled onto the 10 m grid covering bounds (CRS). Only the needed part is fetched;
    anything outside the raster comes back as 0."""
    tf = from_origin(bounds[0], bounds[3], RES, RES)
    with rasterio.open(href) as src, WarpedVRT(src, crs=CRS, transform=tf, width=shape_hw[1], height=shape_hw[0],
                                               resampling=resampling) as vrt:
        return vrt.read(band)


def worldcover(bounds, shape_hw):
    """ESA WorldCover 2021 land-cover classes (made from Sentinel-1 and -2) on the grid."""
    lons, lats = to_ll([bounds[0], bounds[2], bounds[0], bounds[2]], [bounds[1], bounds[1], bounds[3], bounds[3]])
    out = np.zeros(shape_hw, np.uint8)
    for lat in {int(v // 3 * 3) for v in lats}:
        for lon in {int(v // 3 * 3) for v in lons}:
            out = np.maximum(out, read(WORLDCOVER.format(lat=lat, lon=lon), bounds, shape_hw, Resampling.nearest))
    return out


def doy(s):
    return date.fromisoformat(s["date"]).timetuple().tm_yday


def clear_scenes(scenes, bounds, shape_hw, corridor):
    """[(scene, bad-pixel mask)] for scenes whose corridor is cloud-free here."""
    area, out, tried = box(*bounds), [], 0
    for s in scenes:
        if not s["geom"].contains(area) or any(o["date"] == s["date"] for o, _ in out):
            continue
        bad = np.isin(read(s["href"]["scl"], bounds, shape_hw, Resampling.nearest), SCL_BAD)
        if 1 - bad[corridor].mean() >= MIN_CLEAR:
            out.append((s, bad))
        tried += 1
        if tried == MAX_TRIED:
            break
    return out


def pair_up(before, after):
    """Pairs of (last year, this year) scenes closest in day of year, each scene used once. Same sun height
    and the same stage of the growing season, so shadows and leaf colour cancel out."""
    combos = sorted(((abs(doy(b[0]) - doy(a[0])), i, j) for i, b in enumerate(before) for j, a in enumerate(after)))
    pairs, used_b, used_a = [], set(), set()
    for gap, i, j in combos:
        if i in used_b or j in used_a or (gap > MAX_DOY_GAP and pairs):
            continue
        pairs.append((before[i], after[j], gap))
        used_b.add(i), used_a.add(j)
        if len(pairs) == MAX_PAIRS or gap > MAX_DOY_GAP:
            break
    return pairs


def composite(picked, bounds, shape_hw, pool):
    """Median (red, nir, swir22) reflectance of the picked [(scene, bad mask)]."""
    stack = []
    for s, bad in picked:
        bands = list(pool.map(lambda k: read(s["href"][k], bounds, shape_hw, Resampling.bilinear),
                              ("red", "nir", "swir22")))
        x = (np.stack(bands).astype(np.float32) - s["offset"]) / 10000
        x[:, bad | (bands[0] == 0)] = np.nan
        stack.append(x)
    with np.errstate(all="ignore"), warnings.catch_warnings():
        warnings.simplefilter("ignore")
        return np.nanmedian(np.stack(stack), 0)


def index(a, b):
    return (a - b) / (a + b + 1e-6)


def chip(before, after, bounds, shape_hw, geom, line, path, scale=4, half=45):
    """Side-by-side true-colour pictures (last summer | this summer) around a change, with its outline."""
    cx, cy = geom.centroid.x, geom.centroid.y
    h, w = shape_hw
    col, row = int((cx - bounds[0]) / RES), int((bounds[3] - cy) / RES)
    c0, r0 = max(0, min(w - 2 * half, col - half)), max(0, min(h - 2 * half, row - half))
    c1, r1 = min(w, c0 + 2 * half), min(h, r0 + 2 * half)
    cb = (bounds[0] + c0 * RES, bounds[3] - r1 * RES, bounds[0] + c1 * RES, bounds[3] - r0 * RES)
    size = ((c1 - c0) * scale, (r1 - r0) * scale)

    def px(x, y):
        return ((x - cb[0]) / RES * scale, (cb[3] - y) / RES * scale)

    panes = []
    for s in (before, after):
        rgb = np.stack([read(s["href"]["visual"], cb, (r1 - r0, c1 - c0), Resampling.bilinear, b) for b in (1, 2, 3)], -1)
        im = Image.fromarray(rgb).resize(size, Image.LANCZOS)
        d = ImageDraw.Draw(im)
        d.line([px(x, y) for x, y in line.coords], fill=(181, 35, 124), width=2)
        for poly in getattr(geom, "geoms", [geom]):
            d.line([px(x, y) for x, y in poly.exterior.coords], fill=(255, 220, 0), width=2)
        d.text((6, 4), s["date"], fill=(255, 255, 255))
        panes.append(im)
    out = Image.new("RGB", (size[0] * 2 + 6, size[1]), (255, 255, 255))
    out.paste(panes[0], (0, 0))
    out.paste(panes[1], (size[0] + 6, 0))
    out.save(path)


def scene_on(day, lon, lat):
    """The least cloudy Sentinel-2 scene of that day over a point: {date, href}."""
    r = requests.post(STAC, json={"collections": ["sentinel-2-l2a"], "intersects": {"type": "Point", "coordinates": [lon, lat]},
                                  "datetime": f"{day}T00:00:00Z/{day}T23:59:59Z", "limit": 10}, timeout=120)
    r.raise_for_status()
    it = min(r.json()["features"], key=lambda f: f["properties"]["eo:cloud_cover"])
    return dict(date=day, href={k: it["assets"][k]["href"] for k in ("scl", "visual")})


def best_chip(p, geom, line, path, half_m=450):
    """Redraw a finding's before/after picture from the pair of scenes that is clearest over the picture itself
    (the scan only required the corridor to be cloud-free). Returns the two dates used."""
    cx, cy = geom.centroid.x // RES * RES, geom.centroid.y // RES * RES
    bounds, hw = (cx - half_m, cy - half_m, cx + half_m, cy + half_m), (2 * half_m // RES, 2 * half_m // RES)
    best = None
    for b_day, a_day in zip(p["before"], p["after"]):
        b, a = scene_on(b_day, p["lon"], p["lat"]), scene_on(a_day, p["lon"], p["lat"])
        bad = max(float(np.isin(read(s["href"]["scl"], bounds, hw, Resampling.nearest), SCL_BAD).mean()) for s in (b, a))
        if best is None or bad < best[0]:
            best = (bad, b, a)
    chip(best[1], best[2], bounds, hw, geom, line, path)
    return best[1]["date"], best[2]["date"]


def scan_chunk(line_id, line_name, part, km0, before_all, after_all, out_dir, pool):
    """One stretch of line. Returns (findings, coverage record)."""
    bounds, hw, tf = grid(part)
    corridor = features.geometry_mask([part.buffer(REACH_M)], hw, tf, invert=True)
    cover = dict(lineId=line_id, km0=round(km0, 2), km=round(part.length / 1000, 2), before=[], after=[], findings=0)

    pairs = pair_up(clear_scenes(before_all, bounds, hw, corridor), clear_scenes(after_all, bounds, hw, corridor))
    if not pairs:
        return [], cover
    cover["before"], cover["after"] = [p[0][0]["date"] for p in pairs], [p[1][0]["date"] for p in pairs]
    cover["doyGapDays"] = max(p[2] for p in pairs)
    b = composite([p[0] for p in pairs], bounds, hw, pool)
    a = composite([p[1] for p in pairs], bounds, hw, pool)
    b_used, a_used = [pairs[0][0][0]], [pairs[0][1][0]]
    wc = worldcover(bounds, hw)

    ndvi_b, ndvi_a = index(b[1], b[0]), index(a[1], a[0])
    nbr_b, nbr_a = index(b[1], b[2]), index(a[1], a[2])
    forest = (wc == WC_TREE) & (ndvi_b > FOREST_NDVI) & (b[2] < FOREST_SWIR)
    d = nbr_b - nbr_a
    if forest.sum() > 100:
        d = d - np.nanmedian(d[forest])          # year-to-year shift of the whole stretch (haze, sun, season)
    felled = forest & (d > LOSS_DNBR) & (ndvi_a < LOSS_NDVI_AFTER)
    ground = (~np.isin(wc, (WC_TREE,) + WC_SKIP) & (ndvi_b > GROUND_NDVI) & (ndvi_b - ndvi_a > GROUND_DROP)
              & (ndvi_a < GROUND_AFTER))
    kind_map = np.where(felled, 1, np.where(ground, 2, 0)).astype(np.uint8)
    loss = features.sieve((kind_map > 0).astype(np.uint8), MIN_PX, connectivity=4).astype(bool)

    patches = [shape(g) for g, _ in features.shapes(loss.astype(np.uint8), mask=loss, transform=tf, connectivity=4)]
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
        fid = f"s2-{line_id}-{int(km0 * 1000 + part.project(poly.centroid)):07d}"
        out.append(dict(type="Feature", geometry=mapping(shp_transform(to_ll, poly)), properties=dict(
            id=fid, lineId=line_id, lineName=line_name, sensor="sentinel-2",
            kind="felling" if (kind_map[inside] == 1).mean() >= 0.5 else "ground",
            # "clear": a strong signal over a patch big enough to judge by eye. "possible": thinning, or small.
            confidence="clear" if float(np.nanmean(d[inside])) >= 0.33 and poly.area >= 3000 else "possible",
            doyGapDays=cover["doyGapDays"],
            lon=round(lon, 6), lat=round(lat, 6),
            lineKm=round(km0 + part.project(poly.centroid) / 1000, 2),
            distanceM=round(dist), areaHa=round(poly.area / 10000, 2),
            areaWithin100mHa=round(poly.intersection(part.buffer(REACH_M)).area / 10000, 2),
            nearestLon=round(to_ll(near.x, near.y)[0], 6), nearestLat=round(to_ll(near.x, near.y)[1], 6),
            dNBR=round(float(np.nanmean(d[inside])), 3),
            ndviBefore=round(float(np.nanmean(ndvi_b[inside])), 3), ndviAfter=round(float(np.nanmean(ndvi_a[inside])), 3),
            before=cover["before"], after=cover["after"], chip=f"chips/{fid}.png")))
        chip(b_used[0], a_used[0], bounds, hw, poly, part, out_dir / "chips" / f"{fid}.png")
    cover["findings"] = len(out)
    return out, cover


def load_lines(args):
    if args.mission:
        m = json.loads(Path(args.mission).read_text())
        return [(m["line"]["id"], m["line"]["name"], m["stretch"]["coords"])], m["missionId"]
    land = json.loads(Path(args.land).read_text())
    return [(f["properties"]["id"], f["properties"]["name"], f["geometry"]["coordinates"])
            for f in land["lines"]["features"]], "network"


def split(lines):
    """Lines in metres, their lon/lat bounding box, and the ~CHUNK_M stretches to scan: (id, name, part, km0)."""
    geoms = [(i, n, LineString([to_m(*c) for c in coords])) for i, n, coords in lines]
    lons = [c[0] for _, _, cs in lines for c in cs]
    lats = [c[1] for _, _, cs in lines for c in cs]
    bbox = [min(lons) - 0.02, min(lats) - 0.01, max(lons) + 0.02, max(lats) + 0.01]
    jobs = []
    for line_id, line_name, g in geoms:
        n = max(1, round(g.length / CHUNK_M))
        for k in range(n):
            jobs.append((line_id, line_name, substring(g, k * g.length / n, (k + 1) * g.length / n), k * g.length / n / 1000))
    return geoms, bbox, jobs


def grid(part):
    """The 10 m grid around a stretch: (bounds, (rows, cols), transform)."""
    x0, y0, x1, y1 = part.bounds
    bounds = (np.floor((x0 - PAD_M) / RES) * RES, np.floor((y0 - PAD_M) / RES) * RES,
              np.ceil((x1 + PAD_M) / RES) * RES, np.ceil((y1 + PAD_M) / RES) * RES)
    hw = (int((bounds[3] - bounds[1]) / RES), int((bounds[2] - bounds[0]) / RES))
    return bounds, hw, from_origin(bounds[0], bounds[3], RES, RES)


def dedupe(findings):
    """Where lines share a corridor the same change is found once per line. Keep it once, on the nearest line,
    and list the others. Also makes ids unique."""
    findings = sorted(findings, key=lambda f: f["properties"]["distanceM"])
    kept, seen = [], set()
    for f in findings:
        p = f["properties"]
        x, y = to_m(p["lon"], p["lat"])
        twin = next((k for k in kept if np.hypot(k["_xy"][0] - x, k["_xy"][1] - y) < 15
                     and abs(k["properties"]["areaHa"] - p["areaHa"]) <= 0.1 * p["areaHa"]), None)
        if twin:
            twin["properties"].setdefault("alsoLines", []).append(dict(lineId=p["lineId"], lineName=p["lineName"], distanceM=p["distanceM"]))
            continue
        while p["id"] in seen:
            p["id"] += "b"
        seen.add(p["id"])
        f["_xy"] = (x, y)
        kept.append(f)
    for f in kept:
        del f["_xy"]
    return kept


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--mission")
    ap.add_argument("--land")
    ap.add_argument("--workers", type=int, default=6)
    args = ap.parse_args()
    lines, name = load_lines(args)
    out_dir = Path(__file__).parent / "out" / name
    (out_dir / "chips").mkdir(parents=True, exist_ok=True)

    geoms, bbox, jobs = split(lines)
    before_all, after_all = search(bbox, BEFORE), search(bbox, AFTER)
    print(f"{len(geoms)} lines, {sum(g.length for _, _, g in geoms) / 1000:.0f} km; "
          f"scenes: {len(before_all)} before, {len(after_all)} after", flush=True)

    findings, coverage = [], []
    with ThreadPoolExecutor(args.workers) as chunks, ThreadPoolExecutor(args.workers * 3) as pool:
        futs = [chunks.submit(scan_chunk, *j, before_all, after_all, out_dir, pool) for j in jobs]
        for n, f in enumerate(futs, 1):
            try:
                fs, cover = f.result()
            except Exception as e:                      # one unreadable scene must not lose the whole run
                fs, cover = [], dict(lineId=jobs[n - 1][0], km0=round(jobs[n - 1][3], 2), error=repr(e))
            findings += fs
            coverage.append(cover)
            print(f"{n}/{len(jobs)} {cover.get('lineId')} km {cover.get('km0')}: {len(fs)} changes "
                  f"({cover.get('before')} -> {cover.get('after')}) {cover.get('error', '')}", flush=True)

    findings = dedupe(findings)
    findings.sort(key=lambda f: (f["properties"]["distanceM"], -f["properties"]["areaHa"]))
    (out_dir / "changes.geojson").write_text(json.dumps(dict(type="FeatureCollection", features=findings)))
    scanned = sum(c.get("km", 0) for c in coverage if c.get("before") and c.get("after"))
    total = sum(g.length for _, _, g in geoms) / 1000
    (out_dir / "coverage.json").write_text(json.dumps(dict(
        generated=datetime.now(timezone.utc).isoformat(timespec="seconds"), totalKm=round(total, 1), scannedKm=round(scanned, 1),
        before=BEFORE, after=AFTER, reachM=REACH_M, minHa=MIN_PX / 100, chunks=coverage), indent=1))
    print(f"scanned {scanned:.0f} of {total:.0f} km, {len(findings)} changes within {REACH_M} m")


if __name__ == "__main__":
    main()
