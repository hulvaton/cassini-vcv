"""Turn the satellite findings into the console's Plan view: frontend/public/mock/land.json plus evidence pictures.

Keeps the real line routes, roads and towns already in land.json and replaces the findings with the changes
from scan_s2.py, as checked by radar.py and declared.py. Only findings whose pictures were read and judged real are shown
(verdicts.py: read by an AI model, Claude, not by a human); the rest are counted in the note. Every finding gets an explainable
priority score (the factor table the console shows) and plain-language text.

Usage: python to_console.py out/<name> [--max 40]
"""
import argparse
import json
import math
from datetime import date, datetime, timezone
from pathlib import Path

from PIL import Image
from shapely.geometry import LineString, Point, shape
from shapely.ops import substring, transform as shp_transform

from scan_s2 import best_chip, to_ll, to_m
from verdicts import VERDICTS

FRONT = Path(__file__).resolve().parents[1] / "frontend" / "public"
COMPASS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"]
HALF_STRETCH_M = 900          # fly this far each way from the finding
FIRST, ROUND = 80, 45         # score thresholds: fly first / this round / noted
BARE_NDVI = 0.35              # below this the ground is bare soil or rock: digging or building. Clear-cuts stay above 0.39


def day(s):
    return date.fromisoformat(s).strftime("%-d %b %Y")


def ms(s):
    return int(datetime.fromisoformat(s).replace(tzinfo=timezone.utc).timestamp() * 1000)


def where(pt, places):
    """'3 km north-west of Vainikkala' from the nearest town."""
    best = min(places, key=lambda p: Point(to_m(p["lon"], p["lat"])).distance(pt))
    q = Point(to_m(best["lon"], best["lat"]))
    km = q.distance(pt) / 1000
    if km < 1.5:
        return f"near {best['name']}"
    bearing = (math.degrees(math.atan2(pt.x - q.x, pt.y - q.y)) + 360) % 360
    return f"{round(km)} km {COMPASS[round(bearing / 45) % 8]} of {best['name']}"


def bare(p):
    return p["kind"] == "ground" or p["ndviAfter"] < BARE_NDVI


def score(p, today):
    """The priority factors, most important first. Points add up to the score (capped at 100)."""
    d, radar, declared = p["distanceM"], p.get("radar") or {}, p.get("declared")
    f = []
    if d <= 30:
        f.append(("distance", "Within 30 m: inside the line corridor", 40))
    elif d <= 60:
        f.append(("distance", "Within 60 m of the line", 25))
    else:
        f.append(("distance", "Within 100 m of the line", 10))
    if declared is not None and not declared["matched"]:
        f.append(("undeclared", "No declared work matches (forestry register only)", 25))
    if bare(p):
        f.append(("bare", "Bare ground: digging or building, not forestry", 15))
    if radar.get("lastBefore"):                      # the earliest it can have happened, by radar
        age = (today - date.fromisoformat(radar["lastBefore"])).days
        if age <= 183:
            f.append(("recent", "Happened in the last 6 months", 20))
        elif age <= 300:
            f.append(("recent", "Happened in the last 10 months", 10))
    if p["areaHa"] >= 1:
        f.append(("size", "1 ha or more", 10))
    if radar.get("confirmed"):
        f.append(("agree", "Optical and radar agree", 10))
    return [dict(id=i, label=l, points=n) for i, l, n in f], min(100, sum(n for _, _, n in f))


def text(p, km, where_txt, priority, note):
    clear, d = p["confidence"] == "clear", p["distanceM"]
    at = "right at the line" if d <= 5 else f"{d} m from the line"
    name = p["lineName"] if "line" in p["lineName"].lower() else f"the {p['lineName']} line"     # "Line 1263", not "the Line 1263 line"
    name = name.replace("Unnamed", "an unnamed")
    place = f"{'at' if d <= 5 else f'{d} m from'} {name}, {where_txt}"
    if bare(p):
        title, first = f"Ground stripped bare {at}", f"About {p['areaHa']} ha has been stripped to bare ground {place}."
    else:
        title = f"Forest felled {at}" if clear else f"Possible felling or thinning {at}"
        first = f"About {p['areaHa']} ha of forest is gone {place}."
    radar, declared = p.get("radar") or {}, p.get("declared")
    s = [first, "Sentinel-2 pictures from summer 2025 and summer 2026 differ here."]
    if radar.get("firstAfter"):
        s.append(f"Sentinel-1 radar dates it between {day(radar['lastBefore'])} and {day(radar['firstAfter'])}.")
    elif radar.get("confirmed"):
        s.append("Sentinel-1 radar sees the drop too.")
    if declared is not None:
        s.append(f"A felling declaration filed on {day(declared['filed'])} covers it." if declared["matched"]
                 else "No felling declaration covers it.")
    if note:
        s.append(f"From the picture: {note}.")
    action = {"first": f"Fly this {km} km stretch first. Check the corridor edge, the tower bases and whether machines are still there.",
              "round": f"Include this {km} km stretch in the next patrol round.",
              "noted": "No flight needed now. Keep it on the list for the next round."}[priority]
    return title, " ".join(s), action


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--max", type=int, default=40, help="findings shown in the console, highest score first")
    args = ap.parse_args()
    root = Path(args.out)
    feats = json.loads((root / "changes.geojson").read_text())["features"]
    for name in ("radar", "declared"):                       # results of radar.py and declared.py, if they ran
        side = root / f"changes_{name}.json"
        extra = json.loads(side.read_text()) if side.exists() else {}
        for f in feats:
            if f["properties"]["id"] in extra:
                f["properties"][name] = extra[f["properties"]["id"]]
    cover = json.loads((root / "coverage.json").read_text())
    land = json.loads((FRONT / "mock" / "land.json").read_text())
    mission = json.loads((FRONT / "mock" / "mission.json").read_text())
    lines = {f["properties"]["id"]: LineString([to_m(*c) for c in f["geometry"]["coordinates"]]) for f in land["lines"]["features"]}
    m_line = LineString([to_m(*c) for c in mission["stretch"]["coords"]])
    today = date.fromisoformat(cover["generated"][:10])
    last_pass = max([(f["properties"].get("radar") or {}).get("lastPass") or "" for f in feats] + [max(f["properties"]["after"]) for f in feats])

    out = []
    for f in feats:
        p = f["properties"]
        verdict, note = VERDICTS.get(p["id"], ("not looked at", ""))
        if verdict != "real":
            continue
        line = lines[p["lineId"]]
        near = Point(to_m(p["nearestLon"], p["nearestLat"]))
        along = line.project(near)
        part = substring(line, max(0, along - HALF_STRETCH_M), min(line.length, along + HALF_STRETCH_M))
        factors, sc = score(p, today)
        radar, declared = p.get("radar") or {}, p.get("declared")
        out.append(dict(
            id=p["id"], seq=0, priority="first" if sc >= FIRST else "round" if sc >= ROUND else "noted",
            kind="earthworks" if bare(p) else "logging",
            lineId=p["lineId"], lineName=p["lineName"], lon=p["lon"], lat=p["lat"], distanceM=p["distanceM"], areaHa=p["areaHa"],
            firstSeen=ms(radar.get("firstAfter") or min(p["after"])), lastPass=ms(radar.get("lastPass") or max(p["after"])),
            declaredWork=f"Felling declaration filed {day(declared['filed'])} (Finnish Forest Centre)" if declared and declared["matched"] else None,
            where=where(near, land["places"]), stretchKm=round(part.length / 1000, 1),
            stretch=[[round(v, 5) for v in to_ll(x, y)] for x, y in part.coords],
            score=sc, factors=factors, mock=False, confidence=p["confidence"],
            evidence=dict(image=f"evidence/{p['id']}.jpg", before=p["before"][0], after=p["after"][0],
                          radar=f"evidence/{p['id']}-radar.png" if radar.get("plot") else None,
                          radarFrom=radar.get("lastBefore"), radarTo=radar.get("firstAfter")),
            _p=p, _note=note, _geom=shp_transform(to_m, shape(f["geometry"])), _line=line, _on_mission=near.distance(m_line) < 150))

    out.sort(key=lambda x: (-x["score"], x["distanceM"], -x["areaHa"]))
    shown = out[:args.max]
    on_mission = [x for x in out if x["_on_mission"]]       # the simulated patrol flies one stretch
    if on_mission:
        best = on_mission[0]
        best.update(missionId=mission["missionId"], stretch=mission["stretch"]["coords"], stretchKm=round(mission["stretch"]["lengthKm"], 1))
        if best not in shown:
            shown.append(best)

    ev = FRONT / "evidence"
    ev.mkdir(exist_ok=True)
    for old in ev.glob("s2-*"):
        old.unlink()
    for i, x in enumerate(shown, 1):
        p = x["_p"]
        x["seq"] = i
        x["title"], x["reason"], x["action"] = text(p, x["stretchKm"], x["where"], x["priority"], x["_note"])
        png = root / "chips" / f"{x['id']}.best.png"
        if not png.with_suffix(".json").exists():           # the clearest pair of scenes, drawn once
            png.with_suffix(".json").write_text(json.dumps(best_chip(p, x["_geom"], x["_line"], png)))
        x["evidence"]["before"], x["evidence"]["after"] = json.loads(png.with_suffix(".json").read_text())
        Image.open(png).save(ev / f"{x['id']}.jpg", quality=85)
        if x["evidence"]["radar"]:
            (ev / f"{x['id']}-radar.png").write_bytes((root / "radar" / f"{x['id']}.png").read_bytes())
        for k in [k for k in x if k.startswith("_")]:
            del x[k]

    got = lambda name, key: sum(1 for f in feats if (f["properties"].get(name) or {}).get(key))
    seen = [VERDICTS.get(f["properties"]["id"], ("not looked at",))[0] for f in feats]
    lons, lats = [x["lon"] for x in shown], [x["lat"] for x in shown]
    land.update(
        mock=False, lastPass=ms(last_pass), findings=shown, watchedKm=round(cover["totalKm"]),   # one length everywhere
        note=(f"Real results. Copernicus Sentinel-2, summer 2025 against summer 2026, along {cover['scannedKm']:.0f} km of line: "
              f"{len(feats)} places within {cover['reachM']} m of a line lost forest or ground cover ({cover['minHa']} ha or more). "
              f"Sentinel-1 radar confirms {got('radar', 'confirmed')}. A felling declaration filed beforehand covers {got('declared', 'matched')}. "
              f"An AI model (Claude) read the pictures of {len(seen) - seen.count('not looked at')}: {seen.count('real')} real, "
              f"{seen.count('farm')} farm fields, {seen.count('unclear')} unclear. The {len(shown)} listed are the ones it judged real. No human has checked them."),
        scan=dict(scannedKm=cover["scannedKm"], totalKm=cover["totalKm"], changes=len(feats), radarConfirmed=got("radar", "confirmed"),
                  declared=got("declared", "matched"), lookedAt=len(seen) - seen.count("not looked at"), real=seen.count("real"),
                  farm=seen.count("farm"), unclear=seen.count("unclear"), reachM=cover["reachM"], minHa=cover["minHa"],
                  generated=cover["generated"]),
        bounds=[[round(min(lons) - 0.18, 3), round(min(lats) - 0.1, 3)],
                [round(max(lons) + 0.18, 3), round(min(61.45, max(lats) + 0.1), 3)]])     # the console's map ends at 61.5 N
    (FRONT / "mock" / "land.json").write_text(json.dumps(land, ensure_ascii=False, separators=(",", ":")))
    by = {k: sum(1 for x in shown if x["priority"] == k) for k in ("first", "round", "noted")}
    print(f"{len(feats)} changes, {len(shown)} shown: {by}")


if __name__ == "__main__":
    main()
