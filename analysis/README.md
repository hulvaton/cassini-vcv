# Analysis

Weekend work (night of 27–28 Nov 2026). Two parts:

1. **Satellite, for the Plan view:** where did forest or ground cover disappear within 100 m of a 400 kV line? Real results for all 705 km of line in the console.
2. **Drone, for the Fly and Report views:** what is on the ground on this pass that was not there on the last one? **Real** on the team's test flight of 28 Nov: two of three placed items found. One site, Draft numbers.

**What the satellite part can see:** felling, clearing and earthworks of 0.1 ha or more. **What it cannot:** one machine, a person, a small structure. That is the drone's job.

## Results: 705 km of 400 kV line in southern Finland

| | Count |
|---|---|
| Line scanned | 705 of 705 km |
| Places that lost forest or ground cover within 100 m, 0.1 ha or more | **157** (233 ha) |
| Inside 30 m of a line | 80 |
| Covered by a felling declaration filed beforehand | 101 |
| Not covered | 56 |
| Radar agrees (lasting drop) | 71 |
| Radar could put a date on it | 61 |
| Shown in the console, each judged real from its picture by an AI model (Claude). No human check yet | 40, of which 10 "fly first" (15.9 km to fly) |

**The 56 undeclared, each picture read by an AI model (Claude), not by a human** (`verdicts.py`): 18 real, 19 farm fields, 19 too small or ambiguous to call. The 18 real ones are what Fingrid asked about, people and machines near the line: road works crossing under a line, a quarry growing towards a line, a 6 ha construction site, clearing and ground works at substations, strips cleared inside the corridor.

**The 32 largest declared ones:** all 32 real. Mostly plain clear-cuts. Also a 25 ha construction site and a quarry extension that were declared as fellings first.

**The mission stretch** (Kymi - Yllikkälä, 20 km): 3 changes, all on declared fellings. The largest is 3.4 ha, 14 m from the line, declared on 10 Dec 2024. Radar puts the felling between 7 Oct and 18 Nov 2025. It scores 60 ("this round"), not "fly first".

## How we know the checks mean something

| Check | On the real changes | On 60 patches of standing forest the scan did not flag (`control.py`) |
|---|---|---|
| A felling declaration covers it | 101 of 142 fellings (71 %) | 16 of 60 (27 %) |
| Radar sees a lasting drop | 46 of the 55 clear, declared fellings (84 %) | 0 of 60 |
| Radar says "this was forest" | 101 of 101 declared fellings | 56 of 60 |

- A declaration is evidence, not proof: a quarter of ordinary forest near the lines carries one.
- The radar thresholds were chosen on this same data, so expect slightly worse elsewhere.
- **Farm fields are the main false alarm.** ESA WorldCover labels some fields as tree cover. Radar removes most of them: before the change, 18 of the 19 farm fields were more than 1 dB darker than the forest around them, and none of the 101 declared fellings was (`check_rules.py`). One field passes.
- For land that was **not** forest by this rule (38 of the 157: fields, but also quarries and road works on open ground), radar cannot tell a real change from a field. Those need someone to read the picture (here an AI model did) or a field-parcel map.

## The pipeline

| Step | Script | Data | Account |
|---|---|---|---|
| 1. Find changes | `scan_s2.py` | Copernicus Sentinel-2 L2A, summer 2025 against summer 2026 (Earth Search on AWS). Forest mask: ESA WorldCover 2021 | No |
| 2. Second opinion and date | `radar.py` | Copernicus Sentinel-1 RTC, every pass since June 2025 (Microsoft Planetary Computer) | No |
| 3. Independent check | `declared.py` | Felling declarations, Finnish Forest Centre (open data, CC BY 4.0). **Not space data: used for checking only. Needs the team's agreement before it goes in the pitch.** | No |
| 4. Base rates | `control.py`, `check_rules.py` | Re-runs 2 and 3 on unchanged forest; compares with `verdicts.py` | |
| 5. Into the console | `to_console.py` | Writes `frontend/public/mock/land.json` and `frontend/public/evidence/` | |

```bash
uv venv -p 3.12 .venv && uv pip install -p .venv/bin/python numpy rasterio shapely pyproj requests pillow opencv-python-headless "anthropic[bedrock]"
```

```bash
.venv/bin/python scan_s2.py --land ../frontend/public/mock/land.json --workers 10
```

```bash
.venv/bin/python radar.py out/network
```

```bash
.venv/bin/python declared.py out/network
```

```bash
.venv/bin/python to_console.py out/network --max 40
```

The numbers on this page come from the run of 28 Nov 2026, kept in `results/` (the small result files; pictures and caches are not in git, and declaration numbers are left out).

On a laptop: scan 50 minutes, radar 40, declarations 2 to 8. Everything is read in place; no scene is downloaded whole. `out/` and `cache/` are not in git. The radar series are cached in `out/<name>/radar/`, so changing a threshold costs no downloads.

### Step 1 in detail

- Lines are cut into 4 km stretches. For each, every June-to-September scene is checked for cloud over the corridor.
- Last year's and this year's scenes are **paired by day of year** (at most 16 days apart), up to three pairs, and the median is used. Same sun height, same stage of the growing season, so tree shadows in the corridor and leaf colour cancel out. Pairing and the land-cover mask together took the test stretch from 10 flags to 4; the dropped ones were corridor shadow and fields.
- "Felled": closed tree canopy last summer, and the NBR index dropped by 0.20 or more after removing the stretch-wide shift. "Ground": green open land last summer, bare now.
- Patches closer than 30 m are one event. Events under 0.1 ha, or further than 100 m from the line, are dropped. Where lines share a corridor an event is kept once (181 before, 157 after).
- In the console, "bare ground" (NDVI under 0.35 afterwards) is shown as earthworks: clear-cuts keep slash and undergrowth and stay above 0.39.

### Step 2 in detail

A felled patch scatters less cross-polarised (VH) radar signal than standing forest. The script follows each patch's VH brightness against the unchanged forest around it, on every track, and finds where the mean dropped for good.

- **Agrees:** a lasting drop of 0.5 dB or more, at least 8 standard errors.
- **Was forest:** before the change the patch is within 1 dB of the forest around it.
- **Dated:** patches of 0.5 ha or more. The date is a range: every split that explains the series nearly as well as the best one. **Median range 90 days; 8 of 61 within 30 days.** The signal is about 1 dB, so the date is rarely sharper than a season.

## What failed

**Radar-first scan (`scan_s1.py`): not reliable, not used.** The idea was to find fresh fellings from Sentinel-1 alone in the dark season, when Sentinel-2 is blind. Tested by hindcast: pretend it is 20 Dec 2025 or 31 Jan 2026 and ask whether the scan finds the 3.4 ha felling we know happened that autumn. It did not, at either date, with either threshold set. Measured reason: in its first two months the patch was about 1 dB darker on three tracks and 0.2 dB on the fourth, which is inside pixel noise. Radar confirms a change once optical has found the patch. Finding it blind needs patch-level statistics we have not built.

**So the honest latency today:** a change is found at the next cloud-free summer picture. A felling in October is found the following June.

## Drone: pass B against pass A (`drone.py`)

Needs no telemetry. Each frame of pass B is matched by image content to the frame of pass A showing the same ground, laid over it, and compared. Four things keep treetops from drowning the result; the first four came out of H's experiment on the real footage (`drone_x.py` in the release `footage-2026-11-28`), the fifth is new:

1. **Follow the route:** besides look-alike frames, also try the A frames next to the last match. Both passes fly the line in order.
2. **Compare at 2560 px** (match at 1280), so a small object is more than a few pixels.
3. **Nearby colours:** a pixel of B is a change only if its colour lies outside everything A shows within 40 px. A treetop seen from a slightly different spot is explained by its own neighbours.
4. **Tall or flat:** pass B is laid over itself 2 seconds later. Things on the ground line up, treetops shift. Each change gets the share of its box that is tall.
5. **One object, many frames:** changes that are the same spot in consecutive frames are joined into one object, kept if seen in 3 or more frames.

Output: per object, the frames it was seen in, a before/after cut-out, a size in metres when the ground resolution is given, and `review.jpg`, one sheet of the flat-ground objects for a person to check. It does not name the object.

```bash
.venv/bin/python drone.py --a PASS_A.mp4 --b PASS_B.mp4 --out out/drone/NAME --gsd 0.039
```

### Real footage: the team's test site, 28 Nov 2026 (Real, Draft, one site)

Two passes at 100 m over an 800 m stretch of a 110 kV line in frosty forest, 13 minutes apart, 4K video straight down, no position data. For pass B the team placed a red towel, a standing person and a black backpack. Footage: release `footage-2026-11-28`. Result: `results/drone/test-site-100m/`.

| | The script as it was last night (H's run) | Now |
|---|---|---|
| Frames of pass B matched to pass A | 111 of 195 | 184 of 195 |
| Changes flagged, frame by frame | 2,562, mostly treetops | 1,531 |
| Objects seen in 3 or more frames | not built | 92 |
| ... of them on flat ground | not built | **9** |
| Red towel, 1.5 x 1.1 m | missed: its frames found no match | **found:** one object, 20 frames in a row |
| Person standing, 0.7 x 0.5 m from above | missed | **found:** one object, 19 frames in a row |
| Black backpack | missed | **missed** |

- **The other 7 flat-ground objects** were each seen in 3 or 4 frames: frost or snow on low vegetation that differed between the passes (an AI model's reading of `review.jpg`, not checked by a person). The two real items are the only ones seen in more than 4 frames. A rule "seen for most of the time it was in view" would leave just those two; it is not built, and it would be a rule chosen after seeing the answer.
- **How far apart the passes were:** pass A's picture centre lands a median 5.0 m to the side in pass B (9 frames in 10 within 14.4 m, largest 16.4 m), and pass A's pictures are 2 % larger in scale (about 2 m lower). That is 5 to 16 % of the flying height. The number includes any difference in camera tilt (3° is 5 m at 100 m), and we do not know yet whether pass B was steered by hand or by the app. A 20 cm position (Galileo HAS) is 0.2 % of 100 m.
- **Speed:** about 1.5 s per 4K frame on a laptop, 5 to 9 minutes for the pass.
- **Naming at 100 m does not work** (`--describe`, an AI model's reading). Shown the 9 cut-outs, the model called the towel "a small red-and-white object ... its identity is unclear" and the person "a small dark blob". It did sort 3 of the 7 false alarms as light or vegetation only. At 4 cm per pixel there is not enough picture to name anything. That is what the close look is for.
- **Limits:**
  - The thresholds were chosen on this footage. One site, one day, one kind of ground (frost, no leaves).
  - The backpack is missed: within 1.5 m of it pass A shows soil just as dark, so the nearby-colours test explains it away.
  - Sizes rest on a guessed ground resolution (0.039 m per pixel, from an assumed 73 degree lens): good to about 15 %.
  - No positions: the footage has no GPS. The console's three positions were placed by hand from a tower in the picture (`docs/api-contract.md`).

### How far apart may two passes be? (`offset_test.py`, experiment on real footage, Draft)

One real pass at 100 m is compared with itself: "pass B" is the same video a fraction of a second to 3 seconds later, so the drone has flown on by a known distance and nothing on the ground has changed. Everything flagged is a false alarm. 60 frame pairs per row, forest and corridor. Result files: `results/drone/offset-test/`.

| Passes apart | Share of flying height | Usual tolerance (40 px, 2.3 m): objects flagged, on flat ground | Tight tolerance (8 px, 0.5 m): objects flagged, on flat ground |
|---|---|---|---|
| 0.2 m | 0.2 % | 0, 0 | 0, 0 |
| 1.4 m | 1.4 % | 0, 0 | 0, 0 |
| 3.4 m | 3.4 % | 0, 0 | 143, 18 |
| 6.8 m | 6.8 % | 1, 0 | 62, 21 |
| 13.6 m | 13.6 % | 115, 9 | 94, 30 |
| 20.2 m | 20.2 % | 152, 21 | 108, 77 |

- **With the usual tolerance, no false alarms up to 3.4 m apart; they start near 7 m and are many by 14 m.** This fits the geometry: the tolerance absorbs a treetop shifting 2.3 m, which a 20 to 25 m tree does when the passes are 7 to 9 m apart.
- **The team's real passes were 5 to 16 m apart**, on the steep part of the curve. That is where their 7 false alarms on flat ground and 83 tall objects come from, together with frost changing between the passes (which this test leaves out).
- **A tight tolerance works only when the passes are within about 1.4 m.** Tight is what a low-contrast object needs: the backpack is lost at 40 px because soil just as dark lies within 2.3 m of it. So a repeat good to decimetres would let the comparison look for such objects. **Not shown:** that the backpack is then found. In H's test with a small tolerance it stood far out (82 against a threshold of 14) but was under the size cut-off.
- **Reading for positioning** (Draft): this method needs the repeat within 3 to 4 % of the flying height, and within about 1.5 % for the tight setting. Hand-flown, the team's repeat was 5 to 16 %. Ordinary GNSS (2 to 5 m) sits at the edge of the first and outside the second. Galileo HAS's 20 cm target is 0.2 %.
- **Limits:** one pass, one forest, one height; the offset is along the route, not to the side; same minute, so no change of light or frost; the ground resolution is an estimate.

### The 60 m pair, same settings (Real, Draft)

Same site, passes at 13:40 and 13:54 at 60 m. Which is A and which is B is inferred from the times and the towel. Result: `results/drone/test-site-60m/`.

- 2,486 raw changes in 215 of 228 frames, 155 objects, **32 on flat ground**. More false alarms than at 100 m (32 against 9): many sit where one pass's picture is blurred by motion, the rest are frost.
- **Towel found** (9 frames). **One dark object found**, 0.5 x 0.4 m, 10 frames: the person or the backpack, H to say which. So one of those two is missed here as well.
- **Naming works better with more pixels:** the model called the towel "a colorful red-pink patterned object, likely a tarp or blanket" (at 100 m: "identity unclear"). The dark object stayed "a small dark blob". An AI model's reading.
- The picture centres were a median 6.4 m apart, at most 12.4 m.

### Self-test, all SYNTHETIC (`--selftest`)

Frames of one public top-down drone clip stand in for two passes flown a little apart; seven flat-coloured objects (car, tarp, pallet, ladder, person-sized, green tarp, grey crate) are pasted into "pass B". 10 frame pairs per row, single frames compared, so without the tall check and without joining into objects. Re-run 28 Nov with the comparison as it is now.

| Offset between passes, as share of flying height | Objects found | False alarms per frame |
|---|---|---|
| 0.4 % | 69 of 70 | 1.9 |
| 1.2 % | 68 of 70 | 1.3 |
| 2.5 % | 70 of 70 | 1.8 |
| 4.9 % | 67 of 70 | 1.0 |
| 9.7 % | 68 of 70 | 2.6 |

- Last night's version of this table (0.2 to 0.6 false alarms up to 2.5 %, 6.3 at 9.7 %) led to "keep the repeat pass within 2.5 % of the flying height". The real passes were 5 to 16 % apart and the two items were still found, so that reading was too strict for objects on open ground. 83 of the 92 objects on the real passes are tall things; how much of that is the offset and how much is frost that changed between the passes is not separated.
- Pasted objects have hard edges and a black shadow. The misses are the grey crate, the pallet and the green tarp: low contrast against their surroundings, like the real backpack.

### Naming (`--describe`, optional)

The cut-out of each flat-ground object goes to Claude Opus 5.5 on Amazon Bedrock (EU inference profile, Stockholm), which answers with a kind (vehicle, machine, person, stored material, structure, ground works, vegetation change, light or shadow only, cannot tell) and one sentence. Credentials come from the usual AWS chain: `AWS_PROFILE=<your profile> .venv/bin/python drone.py --describe --out out/drone/NAME`. The comparison itself never calls a model.

### Not built

- Position on the map and distance to the line (needs a known point in the frame; see `docs/api-contract.md`).
- A second look at lower height feeding the naming.
- Anything for the backpack: a low-contrast object on similar ground.

## From a trigger to a route (`flightplan.py`)

One flight, two triggers: a satellite finding, or a fault the grid has located to "km 13.6, give or take 1 km".

```bash
.venv/bin/python flightplan.py --finding s2-osm-41282082-0030045 --out out/plans/no001
```

```bash
.venv/bin/python flightplan.py --line osm-8119193 --km 13.6 --pm 1.0 --look 28.24689,60.88360 --out out/plans/fault
```

- **Stage 1, sweep:** along the line at 120 m, a picture every 20 m, for the comparison in `drone.py`.
- **Stage 2, close look:** per inspection point, a pass at 50 m beside the line on the point's side, following the line's bends, camera pointed at the point. No low leg comes within 50 m of any line in the network; if both sides are blocked by a parallel line the close look is skipped and the script says so.
- **Output:** a QGroundControl `.plan` for PX4 (same item layout as `alan-vcv`'s `alan/flightplan.py`), a `.geojson` to look at, and a `.stretch.json` in the shape of `mission.json`'s `stretch`, so the patrol simulation can fly any finding. Examples for No. 001, No. 002 and a fault are in `results/plans/`.
- **Checked:** `--selfcheck` plans all 157 findings and tests every file as written: no height above 120 m, no low leg closer than 50 m to a line. 156 get a close look, 1 does not. A typical finding is 3.7 km flown, about 7 minutes.
- **Not done:**
  - The files have not been flown, in a simulator or for real, and have not been opened in QGroundControl. No autopilot simulator fits on this laptop.
  - The sweep does not yet feed the close look: `drone.py` gives pixel boxes, not map positions. Inspection points come from the satellite finding or are typed in.
  - Heights are relative to the take-off point. Right over a short flat stretch, wrong over hills.
  - 120 m, 50 m, the 50 m keep-out and the speeds are our assumptions, not the operator's rules. Airspace is not checked. Every route here goes beyond line of sight, which needs an authorisation.

## Open decisions for the team

1. **Felling declarations in the pitch?** They are national data, not space data. Today they are a check and a score factor ("no declared work matches").
   - Several top findings are works at substations, most likely Fingrid's own. A felling register cannot know about those. **The operator's own planned-works list is the missing input**: with it, "nobody announced this" becomes a real signal.
2. **Which stretch does the simulated patrol fly?** Its stretch holds only declared forestry, so "Fly this stretch" now sits on finding No. 026 ("this round"), not No. 001. The demo script "select No. 001, press Fly" no longer works as written. The top real findings elsewhere: road works under Anttila - Nurmijärvi (25.0365 E, 60.5157 N), a 6 ha construction site 55 m from Line 1263 (26.2669 E, 60.4678 N), substation works on KR-KM (28.0311 E, 61.0165 N).
3. **Mission finding format** (`frontend/src/types.ts`): `kind` allows three values, `photo` is not a file path, `sigmaM` is the drone's position uncertainty, not the finding's. Drone findings need a picture path, a size and their own uncertainty.
4. **Who builds the Report view.** Default: add pictures to the Fly view's finding panel, as done here for Plan.
5. **Console files touched by this branch:** `types.ts` (optional `evidence`, `confidence`), `Land.tsx` (evidence section, dates with year), `copy.ts`, `PatrolApp.tsx` (status line), `ChartView.tsx` (map's northern limit 61.3 to 61.5), `styles.css`.

## Limits to say out loud

- 10 m pixels. The smallest thing reported is 0.1 ha.
- Optical works June to September at this latitude.
- Line routes are from OpenStreetMap, a few metres off. "Within 30 m" means "at the corridor", not a tape measure.
- A felling declaration says work was announced, not that it was done safely. The Forest Centre's code lists were not verified, so declarations are reported by filing date only.
- The verdicts in `verdicts.py` and the "From the picture" notes in the console are an AI model's (Claude's) reading of 10 m images during the build session. No human has checked them, and the reading is not yet a script anyone can re-run.
- The priority score's weights are ours and untested with Fingrid.
