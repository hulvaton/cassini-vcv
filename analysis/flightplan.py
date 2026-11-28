"""From a trigger to a patrol route an autopilot can fly.

Two triggers, one flight:
    python flightplan.py --finding s2-osm-41282082-0030045 --out out/plans/no001
        a satellite finding: fly the stretch around it and take a close look at it
    python flightplan.py --line osm-8119193 --km 13.6 --pm 1.0 --out out/plans/fault [--look LON,LAT ...]
        a fault located at km 13.6 +- 1.0 km of a line: fly that stretch; close looks only where --look says
    python flightplan.py --selfcheck
        plans a route for all 157 findings and tests each against the height and keep-out rules

The route has two stages:
    1. Sweep: along the line at SWEEP_ALT with the camera triggering, for the picture comparison (drone.py).
    2. Close look, once per inspection point: a low pass PARALLEL to the line, on the point's side, never closer
       than KEEP_OUT to any line in the console's network, camera pointed at the point.

Writes OUT.plan (QGroundControl mission, PX4, the same item layout as alan-vcv's alan/flightplan.py),
OUT.geojson (to look at) and OUT.stretch.json (the stretch in mission.json's shape, for the patrol simulation).

NOT built: turning a change found during the sweep into an inspection point in flight. drone.py reports pixel
boxes, not map positions, so today the inspection points come from the satellite finding or are typed in.
Heights are relative to the take-off point, as in alan-vcv's plans: fine over a short, flat stretch, wrong over
hills. Airspace is not checked. Beyond the pilot's line of sight this flight needs an authorisation.
"""
import argparse
import json
import math
from pathlib import Path

from pymavlink.mavutil import mavlink as mav
from shapely.geometry import LineString, Point, shape
from shapely.ops import substring, transform as shp_transform

from scan_s2 import to_ll, to_m

HERE = Path(__file__).parent
LAND = HERE.parent / "frontend" / "public" / "mock" / "land.json"
FINDINGS = HERE / "results" / "network" / "changes.geojson"

# Our assumptions, not the grid operator's rules. Tune with them.
SWEEP_ALT = 120.0        # m above take-off: the open-category ceiling, and the widest view
LOOK_ALT = 50.0          # m above take-off for the close look
KEEP_OUT = 50.0          # m: no low leg comes closer than this to any line, sideways
PASS_HALF = 100.0        # m: the close-look pass runs this far each way along the line
HALF_STRETCH = 900.0     # m: a satellite finding gets this much sweep each way (as in the console)
HOME_ASIDE = 60.0        # m: take off this far to the side of the line, not under it
SWEEP_SPEED, LOOK_SPEED = 15.0, 5.0    # m/s
TRIGGER_M = 20.0         # a picture every 20 m of sweep


def network():
    """Every line the console knows: {id: (name, LineString in metres)}."""
    land = json.loads(LAND.read_text())
    return {f["properties"]["id"]: (f["properties"]["name"], LineString([to_m(*c) for c in f["geometry"]["coordinates"]]))
            for f in land["lines"]["features"]}


def close_look(target, line, lines):
    """A low pass beside `line` for looking at `target`: its points in metres, in line order, or None if no
    side is clear. The pass follows the line's bends: a straight cut between its ends can come too close."""
    along = line.project(target)
    part = substring(line, max(0, along - PASS_HALF), min(line.length, along + PASS_HALF))
    a, b = line.interpolate(max(0, along - 1)), line.interpolate(min(line.length, along + 1))
    left = (b.x - a.x) * (target.y - a.y) - (b.y - a.y) * (target.x - a.x) >= 0      # target's side of the line
    aside = max(KEEP_OUT, target.distance(line))
    for side in (left, not left):                                  # the target's side first, then the other
        leg = part.offset_curve(aside if side else -aside)
        if leg.is_empty or leg.geom_type != "LineString":
            continue
        if min(g.distance(leg) for _, g in lines.values()) >= KEEP_OUT - 0.5:
            pts = [Point(c) for c in leg.coords]
            return pts if line.project(pts[0]) <= line.project(pts[-1]) else pts[::-1]
    return None


def plan(line, lo, hi, targets, lines):
    """Mission items as (command, lon, lat, height or None, extra params), and the notes to print."""
    part = substring(line, lo, hi)
    start = Point(part.coords[0])
    home = Point(part.offset_curve(HOME_ASIDE).coords[0])
    items, notes = [], []
    wp = lambda p, alt: items.append((mav.MAV_CMD_NAV_WAYPOINT, *to_ll(p.x, p.y), alt, None))
    items.append((mav.MAV_CMD_NAV_TAKEOFF, *to_ll(home.x, home.y), SWEEP_ALT, None))
    items.append((mav.MAV_CMD_DO_CHANGE_SPEED, None, None, None, [1, SWEEP_SPEED, -1, 0, 0, 0, 0]))
    wp(start, SWEEP_ALT)
    items.append((mav.MAV_CMD_DO_SET_CAM_TRIGG_DIST, None, None, None, [TRIGGER_M, 0, 1, 0, 0, 0, 0]))
    for c in part.coords[1:]:
        wp(Point(c), SWEEP_ALT)
    items.append((mav.MAV_CMD_DO_SET_CAM_TRIGG_DIST, None, None, None, [0, 0, 1, 0, 0, 0, 0]))
    for t in sorted(targets, key=line.project, reverse=True):      # on the way back, the far one first
        if not lo <= line.project(t) <= hi or t.distance(line) > 150:
            notes.append(f"no close look at {to_ll(t.x, t.y)}: it is not on this stretch")
            continue
        leg = close_look(t, line, lines)
        if leg is None:
            notes.append(f"no close look at {to_ll(t.x, t.y)}: another line is within {KEEP_OUT:.0f} m on both sides")
            continue
        leg = leg[::-1]                                             # flown towards take-off
        far, near = leg[0], leg[-1]
        lon, lat = to_ll(t.x, t.y)
        wp(far, SWEEP_ALT)                                          # cross to the pass at sweep height, then descend
        items.append((mav.MAV_CMD_DO_CHANGE_SPEED, None, None, None, [1, LOOK_SPEED, -1, 0, 0, 0, 0]))
        items.append((mav.MAV_CMD_DO_SET_ROI_LOCATION, None, None, None, [0, 0, 0, 0, lat, lon, 0]))
        for q in leg:
            wp(q, LOOK_ALT)
        wp(near, SWEEP_ALT)
        items.append((mav.MAV_CMD_DO_SET_ROI_NONE, None, None, None, [0, 0, 0, 0, 0, 0, 0]))
        items.append((mav.MAV_CMD_DO_CHANGE_SPEED, None, None, None, [1, SWEEP_SPEED, -1, 0, 0, 0, 0]))
    items.append((mav.MAV_CMD_NAV_RETURN_TO_LAUNCH, None, None, None, [0] * 7))
    return part, home, items, notes


def qgc(home, items):
    """QGroundControl .plan, items laid out as alan-vcv's alan/flightplan.py writes them."""
    out = []
    for cmd, lon, lat, alt, extra in items:
        nav = lon is not None
        out.append({"type": "SimpleItem", "autoContinue": True, "command": cmd, "doJumpId": len(out) + 1,
                    "frame": mav.MAV_FRAME_GLOBAL_RELATIVE_ALT if nav else mav.MAV_FRAME_MISSION,
                    "params": [0, 0, 0, None, lat, lon, alt] if nav else extra,
                    "Altitude": alt if nav else SWEEP_ALT, "AltitudeMode": 1, "AMSLAltAboveTerrain": None})
    lon, lat = to_ll(home.x, home.y)
    return {"fileType": "Plan", "version": 1, "groundStation": "QGroundControl",
            "mission": {"version": 2, "firmwareType": mav.MAV_AUTOPILOT_PX4, "vehicleType": 2, "cruiseSpeed": SWEEP_SPEED,
                        "hoverSpeed": LOOK_SPEED, "plannedHomePosition": [lat, lon, 0], "items": out},
            "geoFence": {"circles": [], "polygons": [], "version": 2}, "rallyPoints": {"points": [], "version": 2}}


def track(doc):
    """The flown path of a .plan as [(x, y, height)] in metres."""
    return [(*to_m(i["params"][5], i["params"][4]), i["params"][6]) for i in doc["mission"]["items"]
            if i["command"] in (mav.MAV_CMD_NAV_TAKEOFF, mav.MAV_CMD_NAV_WAYPOINT)]


def check(doc, lines):
    """The rules the route must keep, tested on the file as written. Returns the smallest low-leg clearance."""
    pts = track(json.loads(json.dumps(doc)))
    assert pts and all(0 < h <= SWEEP_ALT for *_, h in pts), "a height is outside 0..SWEEP_ALT"
    clear = math.inf
    for (x0, y0, h0), (x1, y1, h1) in zip(pts, pts[1:]):
        if min(h0, h1) < SWEEP_ALT:                                 # any leg that is low at either end
            leg = LineString([(x0, y0), (x1, y1)]) if (x0, y0) != (x1, y1) else Point(x0, y0)
            clear = min(clear, min(g.distance(leg) for _, g in lines.values()))
    assert clear >= KEEP_OUT - 0.5, f"a low leg is {clear:.0f} m from a line"
    return clear


def selfcheck():
    """Plans a route for every satellite finding and runs check() on each."""
    lines = network()
    feats = json.loads(FINDINGS.read_text())["features"]
    for f in feats:
        line = lines[f["properties"]["lineId"]][1]
        t = shp_transform(to_m, shape(f["geometry"])).buffer(0).intersection(line.buffer(100)).representative_point()
        at = line.project(t)
        _, home, items, _ = plan(line, max(0, at - HALF_STRETCH), min(line.length, at + HALF_STRETCH), [t], lines)
        check(qgc(home, items), lines)
    print(f"{len(feats)} routes planned, all within the height and keep-out rules")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--finding", help="id of a satellite finding in results/network/changes.geojson")
    ap.add_argument("--line", help="line id in the console's land.json, with --km")
    ap.add_argument("--km", type=float, help="where on the line, km from its start")
    ap.add_argument("--pm", type=float, default=1.0, help="how sure: fly this many km each way")
    ap.add_argument("--look", action="append", default=[], help="LON,LAT to take a close look at; repeatable")
    ap.add_argument("--out")
    ap.add_argument("--selfcheck", action="store_true", help="plan every finding and test the rules")
    a = ap.parse_args()
    if a.selfcheck:
        return selfcheck()
    lines = network()
    targets = [Point(to_m(*map(float, s.split(",")))) for s in a.look]
    if a.finding:
        f = next(f for f in json.loads(FINDINGS.read_text())["features"] if f["properties"]["id"] == a.finding)
        line_id = f["properties"]["lineId"]
        line = lines[line_id][1]
        patch = shp_transform(to_m, shape(f["geometry"])).buffer(0)
        target = patch.intersection(line.buffer(100)).representative_point()      # the part of it nearest the line
        targets.append(target)
        lo, hi = line.project(target) - HALF_STRETCH, line.project(target) + HALF_STRETCH
    else:
        line_id, line = a.line, lines[a.line][1]
        lo, hi = (a.km - a.pm) * 1000, (a.km + a.pm) * 1000
    lo, hi = max(0, lo), min(line.length, hi)

    part, home, items, notes = plan(line, lo, hi, targets, lines)
    doc = qgc(home, items)
    clear = check(doc, lines)
    pts = track(doc)
    out = Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.with_suffix(".plan").write_text(json.dumps(doc, indent=1))
    ll = lambda p: [round(v, 6) for v in to_ll(p[0], p[1])]
    out.with_suffix(".geojson").write_text(json.dumps({"type": "FeatureCollection", "features": [
        {"type": "Feature", "properties": {"name": "route", "heightsM": [h for *_, h in pts]},
         "geometry": {"type": "LineString", "coordinates": [ll(p) for p in pts]}},
        *({"type": "Feature", "properties": {"name": "close look"},
           "geometry": {"type": "Point", "coordinates": ll((t.x, t.y))}} for t in targets)]}))
    out.with_suffix(".stretch.json").write_text(json.dumps(dict(
        line=dict(id=line_id, name=lines[line_id][0]), km0=round(lo / 1000, 2),
        stretch=dict(lengthKm=round(part.length / 1000, 2), coords=[ll(c) for c in part.coords]),
        looks=[ll((t.x, t.y)) for t in targets]), indent=1))

    sweep = part.length
    low = sum(math.dist(p[:2], q[:2]) for p, q in zip(pts, pts[1:]) if min(p[2], q[2]) < SWEEP_ALT)
    total = sum(math.dist(p[:2], q[:2]) for p, q in zip(pts, pts[1:])) + math.dist(pts[-1][:2], pts[0][:2])
    climbs = sum(abs(p[2] - q[2]) for p, q in zip(pts, pts[1:])) + 2 * SWEEP_ALT
    minutes = ((total - low) / SWEEP_SPEED + low / LOOK_SPEED + climbs / 3.0) / 60       # 3 m/s up and down
    print(f"{lines[line_id][0]} km {lo / 1000:.2f}-{hi / 1000:.2f}: sweep {sweep / 1000:.2f} km at {SWEEP_ALT:.0f} m, "
          f"{sum(1 for i in items if i[0] == mav.MAV_CMD_DO_SET_ROI_LOCATION)} close look(s) at {LOOK_ALT:.0f} m, "
          f"{total / 1000:.1f} km flown, about {minutes:.0f} min")
    if clear < math.inf:
        print(f"low legs stay {clear:.0f} m or more from every line (limit {KEEP_OUT:.0f} m, our assumption)")
    for n in notes:
        print("note:", n)
    far = max(math.dist(p[:2], (home.x, home.y)) for p in pts)
    print(f"furthest point {far:.0f} m from take-off: {'beyond line of sight, needs an authorisation' if far > 500 else 'within 500 m'}")
    print(f"wrote {out.with_suffix('.plan')}, .geojson, .stretch.json. Heights are above take-off. Airspace not checked.")


if __name__ == "__main__":
    main()
