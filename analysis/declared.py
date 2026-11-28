"""Independent check of the satellite findings: was felling declared on the spot before it changed?

In Finland a forest owner must file a forest-use declaration with the Finnish Forest Centre before felling.
The declarations are open data (CC BY 4.0), published per region and updated daily. They are NOT space data:
we use them only to check the Sentinel findings against a source that never saw a satellite image, and to tell
expected work (declared) from work nobody announced.

A change counts as declared when declarations filed in the three years before the "after" picture cover at
least MIN_COVER of it. Each region file is downloaded, queried and deleted again (they are large).

Usage: python declared.py out/<name> [--regions Etelä-Karjala,Kymenlaakso]
Writes out/<name>/changes_declared.json ({finding id: result}).
"""
import argparse
import json
import shutil
import sqlite3
import subprocess
import zipfile
from pathlib import Path
from urllib.parse import quote

from shapely import from_wkb
from shapely.geometry import shape
from shapely.ops import transform as shp_transform, unary_union

from scan_s2 import to_m

URL = "https://avoin.metsakeskus.fi/aineistot/Metsankayttoilmoitukset/Maakunta/MKI_{}.zip"
REGIONS = ["Etelä-Karjala", "Kymenlaakso", "Uusimaa", "Päijät-Häme", "Kanta-Häme", "Pirkanmaa"]
MIN_COVER = 0.3
VALID_YEARS = 3                    # how long a declaration stays valid
CACHE = Path(__file__).parent / "cache" / "mki"


def gpkg_geom(blob):
    """Geometry from a GeoPackage blob: an 8-byte header, an optional envelope, then standard WKB."""
    envelope = {0: 0, 1: 32, 2: 48, 3: 48, 4: 64}[(blob[3] >> 1) & 7]
    return from_wkb(blob[8 + envelope:])


def fetch(region):
    """Path of the region's GeoPackage, downloading and unpacking it into its own folder if needed."""
    folder = CACHE / region
    found = list(folder.glob("*.gpkg"))
    if found:
        return found[0]
    folder.mkdir(parents=True, exist_ok=True)
    z = folder / "mki.zip"
    subprocess.run(["curl", "-sSL", "--fail", "-m", "1800", "-o", str(z), URL.format(quote(region))], check=True)
    with zipfile.ZipFile(z) as f:
        f.extractall(folder)
    z.unlink()
    return next(folder.glob("*.gpkg"))


def match(db, poly, until):
    """Declarations filed in the VALID_YEARS before `until` that overlap poly: (cover share, latest declaration)."""
    since = f"{int(until[:4]) - VALID_YEARS}{until[4:]}"
    x0, y0, x1, y1 = poly.bounds
    rows = db.execute(
        """select f.geometry, f.forestusedeclarationnumber, f.declarationarrivaldate, f.cuttingrealizationpractice,
                  f.cuttingpurpose
           from forestusedeclaration f join rtree_forestusedeclaration_geometry r on f.id = r.id
           where r.maxx >= ? and r.minx <= ? and r.maxy >= ? and r.miny <= ?
             and f.declarationarrivaldate between ? and ?""", (x0, x1, y0, y1, since, until)).fetchall()
    hits = [(gpkg_geom(b).buffer(0), num, arrived, practice, purpose) for b, num, arrived, practice, purpose in rows]
    hits = [h for h in hits if h[0].intersects(poly)]
    if not hits:
        return 0.0, None
    cover = unary_union([h[0] for h in hits]).intersection(poly).area / poly.area
    _, num, arrived, practice, purpose = max(hits, key=lambda h: h[0].intersection(poly).area)
    return cover, dict(number=num, filed=arrived, practiceCode=practice, purposeCode=purpose)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--regions", default=",".join(REGIONS))
    ap.add_argument("--keep", action="store_true", help="keep the downloaded region files")
    ap.add_argument("--file", default="changes.geojson")
    args = ap.parse_args()
    root = Path(args.out)
    fc = json.loads((root / args.file).read_text())
    polys = [shp_transform(to_m, shape(f["geometry"])).buffer(0) for f in fc["features"]]
    best = [(0.0, None)] * len(polys)

    for region in args.regions.split(","):
        db = sqlite3.connect(fetch(region))
        n = 0
        for i, (f, poly) in enumerate(zip(fc["features"], polys)):
            cover, decl = match(db, poly, max(f["properties"]["after"]))
            if cover > best[i][0]:
                best[i] = (cover, decl)
                n += 1
        db.close()
        print(f"{region}: declarations overlap {n} changes", flush=True)
        if not args.keep:
            shutil.rmtree(CACHE / region)

    out = {f["properties"]["id"]: dict(matched=cover >= MIN_COVER, cover=round(cover, 2), **(decl or {}))
           for f, (cover, decl) in zip(fc["features"], best)}
    (root / args.file.replace(".geojson", "_declared.json")).write_text(json.dumps(out))
    yes = sum(c >= MIN_COVER for c, _ in best)
    print(f"{yes} of {len(best)} changes have a felling declaration filed beforehand; {len(best) - yes} do not")


if __name__ == "__main__":
    main()
