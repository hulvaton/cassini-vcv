"""Does radar tell real changes from farm fields? Compares radar.py's numbers with the by-eye verdicts
(verdicts.py) and with the felling declarations, from the series cached in out/<name>/radar/. No downloads.

Usage: python check_rules.py out/<name>
"""
import json
import sys
from pathlib import Path

import numpy as np

import radar
from verdicts import VERDICTS

root = Path(sys.argv[1])
feats = json.loads((root / "changes.geojson").read_text())["features"]
declared = json.loads((root / "changes_declared.json").read_text())
rows = []
for f in feats:
    p = f["properties"]
    path = root / "radar" / f"{p['id']}.json"
    if not path.exists():
        continue
    obs = json.loads(path.read_text())
    if len(obs) < 2 * radar.MIN_SIDE:
        continue
    _, b = radar.step([tuple(o) for o in obs])
    group = "declared" if declared[p["id"]]["matched"] else VERDICTS.get(p["id"], ("?",))[0]
    rows.append((group, p["kind"], p["confidence"], p["areaHa"], b["levelDb"], b["stepDb"], b["z"], p["id"]))

print(f"{len(rows)} of {len(feats)} changes have a radar series\n")
print("group      n   level before (dB vs forest)        step dB median   confirmed (step<=-1 & z<=-4)")
for g in ("declared", "real", "farm", "unclear"):
    r = [x for x in rows if x[0] == g]
    if not r:
        continue
    lv, st = np.array([x[4] for x in r]), np.array([x[5] for x in r])
    ok = sum(1 for x in r if x[5] <= radar.MIN_STEP_DB and x[6] <= -radar.MIN_Z)
    print(f"{g:9} {len(r):3}   median {np.median(lv):+.1f}  min {lv.min():+.1f}  below {radar.WAS_FOREST_DB}: {(lv < radar.WAS_FOREST_DB).sum():2}"
          f"     {np.median(st):+.2f}           {ok} ({100 * ok // len(r)} %)")
print("\nundeclared, one by one:")
for g, kind, conf, ha, lv, st, z, i in sorted(rows):
    if g in ("real", "farm"):
        print(f"  {g:5} {kind:8} {conf:9} {ha:5.2f} ha  level {lv:+.1f}  step {st:+.2f}  z {z:+6.1f}  {VERDICTS[i][1][:50]}")
