"""Control test: how often do the two checks say "yes" on forest where nothing happened?

Every felling found by scan_s2.py is copied a few hundred metres along its line onto standing forest that the
scan did not flag. radar.py and declared.py are then run on the copies. If declarations cover 64 % of the real
changes but also 40 % of random forest, the match means little. This gives the base rates.

Usage: python control.py out/<name>            (writes out/<name>/control.geojson)
       python radar.py out/<name> --file control.geojson
       python declared.py out/<name> --file control.geojson
"""
import json
import sys
from pathlib import Path

from rasterio import features
from rasterio.transform import from_origin
from shapely.affinity import translate
from shapely.geometry import LineString, mapping, shape
from shapely.ops import transform as shp_transform, unary_union

from scan_s2 import RES, WC_TREE, to_ll, to_m, worldcover

SHIFTS_M = (400, -400, 700, -700, 1000, -1000)
MIN_TREE = 0.85            # share of the copy that must be tree cover
MAX_N = 60

root = Path(sys.argv[1])
feats = json.loads((root / "changes.geojson").read_text())["features"]
land = json.loads((Path(__file__).resolve().parents[1] / "frontend/public/mock/land.json").read_text())
lines = {f["properties"]["id"]: LineString([to_m(*c) for c in f["geometry"]["coordinates"]]) for f in land["lines"]["features"]}
polys = [shp_transform(to_m, shape(f["geometry"])) for f in feats]
taken = unary_union([p.buffer(60) for p in polys])

out = []
for f, poly in zip(feats, polys):
    p = f["properties"]
    if p["kind"] != "felling" or len(out) >= MAX_N:
        continue
    line = lines[p["lineId"]]
    s = line.project(poly.centroid)
    for shift in SHIFTS_M:
        if not 0 < s + shift < line.length:
            continue
        a, b = line.interpolate(s), line.interpolate(s + shift)
        moved = translate(poly, b.x - a.x, b.y - a.y)
        if moved.intersects(taken):
            continue
        x0, y0, x1, y1 = moved.bounds
        bounds = (x0 // RES * RES, y0 // RES * RES, (x1 // RES + 1) * RES, (y1 // RES + 1) * RES)
        hw = (int((bounds[3] - bounds[1]) / RES), int((bounds[2] - bounds[0]) / RES))
        inside = features.geometry_mask([moved], hw, from_origin(bounds[0], bounds[3], RES, RES), invert=True)
        if inside.sum() and (worldcover(bounds, hw)[inside] == WC_TREE).mean() >= MIN_TREE:
            lon, lat = to_ll(moved.centroid.x, moved.centroid.y)
            out.append(dict(type="Feature", geometry=mapping(shp_transform(to_ll, moved)), properties=dict(
                p, id="ctl-" + p["id"][3:], lon=round(lon, 6), lat=round(lat, 6), shiftedM=shift, control=True)))
            taken = taken.union(moved.buffer(60))
            break
(root / "control.geojson").write_text(json.dumps(dict(type="FeatureCollection", features=out)))
print(f"{len(out)} control patches on standing forest")
