"""Sentinel-2 true colour along the mission's route, for the Fly view's map.

A strip about 900 m wide, centred on the route, cut from one Copernicus Sentinel-2 L2A scene (Earth Search on AWS,
no account) and reprojected to Web Mercator so MapLibre can lay it on the map as one image. Edges fade out, so the
strip sits on the plain basemap like a photograph of the route.

Usage (any Python with rasterio, pyproj, shapely, pillow, pystac-client):
    python scripts/build-route-imagery.py [--mission public/mock/mission.json] [--scene S2B_35VNH_20260622_0_L2A]
Without --scene it picks the clearest summer 2026 scene over the strip itself (scene classification: cloud and
cloud shadow within the strip). Writes public/imagery/<missionId>.png and an entry in public/mock/route-imagery.json.
"""
import argparse
import json
import math
import os
from pathlib import Path

import numpy as np

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", AWS_NO_SIGN_REQUEST="YES", GDAL_HTTP_MAX_RETRY="4")

import rasterio  # noqa: E402
import shapely  # noqa: E402
from PIL import Image  # noqa: E402
from pyproj import Transformer  # noqa: E402
from pystac_client import Client  # noqa: E402
from rasterio.enums import Resampling  # noqa: E402
from rasterio.transform import from_origin  # noqa: E402
from rasterio.warp import reproject  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
STAC = "https://earth-search.aws.element84.com/v1"
HALF_M = 450.0     # strip half-width, metres on the ground
FEATHER_M = 140.0  # the outer part of the strip fades to transparent
MARGIN_M = 600.0   # extra ground around the route's ends


def clearest_scene(transform, w, h, strip, bbox, season):
    """The summer scene with the least cloud and cloud shadow inside the strip (Sentinel-2 scene classification)."""
    lon0, lat0, lon1, lat1 = bbox
    items = list(Client.open(STAC).search(collections=["sentinel-2-l2a"], bbox=[lon0, lat0, lon1, lat1], datetime=season,
                                          query={"eo:cloud_cover": {"lt": 30}}, max_items=40).items())
    items.sort(key=lambda i: i.properties["eo:cloud_cover"])
    best = None
    for it in items[:8]:
        scl = np.zeros((h, w), np.uint8)
        with rasterio.open(it.assets["scl"].href) as src:
            reproject(rasterio.band(src, 1), scl, dst_transform=transform, dst_crs="EPSG:3857",
                      src_nodata=0, dst_nodata=0, resampling=Resampling.nearest)
        inside = scl[strip]
        if (inside == 0).mean() > 0.02:                                 # the strip runs off this scene's edge
            continue
        bad = np.isin(inside, [3, 8, 9, 10]).mean()                     # cloud shadow, cloud, cirrus
        print(f"  {it.id}: {100 * bad:.2f} % cloud or shadow in the strip")
        if best is None or bad < best[0]:
            best = (bad, it)
        if bad == 0:
            break
    if best is None:
        raise SystemExit("no summer scene covers the whole strip")
    return best[1]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--mission", default="public/mock/mission.json", help="mission file, relative to frontend/")
    ap.add_argument("--scene", help="Earth Search item id; default: the clearest summer 2026 scene over the strip")
    ap.add_argument("--season", default="2026-06-01/2026-08-31")
    a = ap.parse_args()

    mission = json.loads((ROOT / a.mission).read_text())
    coords = np.array(mission["stretch"]["coords"])
    lat0 = float(coords[:, 1].mean())
    k = math.cos(math.radians(lat0))               # Web Mercator metres per ground metre, at this latitude: 1 / k

    to_merc = Transformer.from_crs(4326, 3857, always_xy=True)
    to_ll = Transformer.from_crs(3857, 4326, always_xy=True)
    mx, my = to_merc.transform(coords[:, 0], coords[:, 1])
    route = shapely.LineString(np.c_[mx, my])

    res = 10.0 / k                                  # one Sentinel-2 pixel (10 m) in Web Mercator units
    pad = (HALF_M + MARGIN_M) / k
    x0, y0, x1, y1 = route.bounds
    x0, y0, x1, y1 = x0 - pad, y0 - pad, x1 + pad, y1 + pad
    w, h = int(math.ceil((x1 - x0) / res)), int(math.ceil((y1 - y0) / res))
    transform = from_origin(x0, y1, res, res)

    strip_mask = None
    if a.scene:
        item = Client.open(STAC).get_collection("sentinel-2-l2a").get_item(a.scene)
    else:
        cols, rows = np.meshgrid(np.arange(w) + 0.5, np.arange(h) + 0.5)
        dist = shapely.distance(shapely.points(x0 + cols.ravel() * res, y1 - rows.ravel() * res), route).reshape(h, w) * k
        strip_mask = dist <= HALF_M
        item = clearest_scene(transform, w, h, strip_mask, to_ll.transform(x0, y0) + to_ll.transform(x1, y1), a.season)
    rgb = np.zeros((3, h, w), np.uint8)
    with rasterio.open(item.assets["visual"].href) as src:     # TCI: true colour, 8 bit, 10 m
        for b in range(3):
            reproject(rasterio.band(src, b + 1), rgb[b], dst_transform=transform, dst_crs="EPSG:3857",
                      src_nodata=0, dst_nodata=0, resampling=Resampling.bilinear)

    # fade: full strength within HALF_M - FEATHER_M of the route, transparent beyond HALF_M
    cols, rows = np.meshgrid(np.arange(w) + 0.5, np.arange(h) + 0.5)
    px = shapely.points(x0 + cols.ravel() * res, y1 - rows.ravel() * res)
    d = shapely.distance(px, route).reshape(h, w) * k               # ground metres
    alpha = np.clip((HALF_M - d) / FEATHER_M, 0, 1)
    alpha = alpha * alpha * (3 - 2 * alpha)                         # smooth edge
    alpha[(rgb == 0).all(0)] = 0

    # a little lift for projectors: boreal forest in true colour is very dark
    lifted = 255 * np.power(rgb / 255.0, 0.8)
    rgba = np.dstack([lifted.transpose(1, 2, 0), alpha * 255]).round().astype(np.uint8)

    mid = mission["missionId"]
    out = ROOT / "public/imagery" / f"{mid}.png"
    out.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(rgba, "RGBA").save(out, optimize=True)

    lon0, lat_top = to_ll.transform(x0, y1)
    lon1, lat_bot = to_ll.transform(x1, y0)
    meta_path = ROOT / "public/mock/route-imagery.json"
    meta = json.loads(meta_path.read_text()) if meta_path.exists() else {}
    meta[mid] = dict(
        url=f"imagery/{mid}.png",
        coordinates=[[lon0, lat_top], [lon1, lat_top], [lon1, lat_bot], [lon0, lat_bot]],
        date=item.properties["datetime"][:10],
        scene=item.id,
        source="Copernicus Sentinel-2 L2A, true colour, 10 m (Earth Search on AWS)",
        halfWidthM=HALF_M,
    )
    meta_path.write_text(json.dumps(meta, indent=1) + "\n")
    print(f"{out} {w}x{h}, {out.stat().st_size / 1e6:.1f} MB; scene {item.id} {meta[mid]['date']}")


if __name__ == "__main__":
    main()
