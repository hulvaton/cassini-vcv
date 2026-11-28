# Data contract between owners

**Status: Draft, Sat 28 Nov 2026, 16:30, written by L. H to confirm the drone-finding part (H2 / L5).**

Data crosses between owners as files. The field-by-field shapes live in [`frontend/src/types.ts`](../frontend/src/types.ts) and are not repeated here. This file says who writes each file, who reads it, and what is still open.

| File | Written by | Read by | Types |
|---|---|---|---|
| `frontend/public/mock/land.json`, `frontend/public/evidence/` | L: `analysis/to_console.py` | Plan view | `LandData`, `LandFinding` |
| `frontend/public/mock/mission*.json` | H: `alan-vcv`, `experiments/e51_patrol_mission.py` | Fly view | `Mission`, `MissionFinding` |
| `frontend/public/footage/<mission>/` | H, by hand today | Fly view finding cards | `MissionFinding.footage` |
| `analysis/results/plans/*.stretch.json`, `*.plan` | L: `analysis/flightplan.py` | H's mission script; a ground station | `stretch` as in `Mission` |

A generated file is changed through its generator. A new field goes into the generator and `types.ts` in the same commit.

## Drone findings (H2 / L5): Draft

The shape is `MissionFinding` with `footage`, as H defined it for the test site. What fills each field today:

| Field | Today (test site, 28 Nov) | From `analysis/drone.py` |
|---|---|---|
| `footage.image` | Before \| after close-up, cut by H | **Built:** the `cutout` of each finding |
| `footage.sizeM` | From the picture's scale | **Built:** `sizeM`, when `--gsd` is given |
| `footage.foundBy` | `comparison` or `eye` | Always `comparison` |
| `footage.clip` | Typed | **Not built.** The frame name gives the pass and the second |
| `kind`, `title` | Typed by H | **Built, optional:** `seen.kind` and `seen.note` from `--describe`. An AI model's reading: label it so |
| `lon`, `lat`, `distanceM`, `footage.side`, `footage.lineRangeM`, `footage.tower` | Placed by hand from the tower in the same picture | **Not built** |

## Open

1. **`sigmaM` on a footage finding.** The three test-site findings carry `sigmaM: 0.1` in the file, the simulated drone's Galileo HAS figure. Their positions were placed by hand from a tower, and `lineRangeM` on the same findings spans about ±6 m. The finding card does not show `sigmaM` for footage findings today, so nothing wrong is on screen. Proposal: in the file, a footage finding's `sigmaM` is its own position uncertainty (half the `lineRangeM` span), so no later reader takes 10 cm as measured. **Decided (H, 28 Nov): yes.** `e51_patrol_mission.py` writes it since alan-vcv 95a3188: towel 6 m, backpack 4 m, person 4.5 m. The OSM tower's own position error is not in it.
2. **Positions without GPS.** The footage has no GPS log. A position needs one known point in the frame (a tower), the picture's scale and its heading. L builds this into `drone.py` once the footage and H's notes are on L's machine; until then positions are by hand.
3. **Footage pictures in git.** Close-ups that show a person: the team decides whether they stay in a public repo. **Decided (H, 28 Nov): public.** The raw footage is public too, in the release `footage-2026-11-28`.
