# Team plan

**Status: DRAFT, updated Sat 28 Nov 2026, 19:50.** Shared with the team. Nothing here is agreed until it says *Agreed*. We are building the pitch and the product at the same time, so expect this file to change during the day.

People: **H** = Hulvaton, product lead, together with H's Claude session. **L** = Lauri, tech lead. **M** = Miska, business lead.

Labels used below:

- for decisions: **Agreed**, **Draft**, **Open**;
- for what the demo shows: **Real** (real data, real result), **Simulated** (computed on a simulated flight), **Sample** (made up, labelled), **Not built**;
- for tasks: `todo`, `doing`, `done`, `blocked`, `dropped`.

## 1. The problem (Draft)

Grid operators check their lines in forests and remote areas largely on foot: someone walks about 10 km to look at one spot. It is slow and costly.

- Fingrid's mentors told us inspection on site is done on foot, and that walking is the sensor they trust ([mentor-notes.md](mentor-notes.md)).
- **Open:** the real numbers (km walked a year, cost per km, time to reach a spot). Ask at the 14:00 mentors.

## 2. What we're building (Draft)

**A space-enabled drone service that lets a grid operator inspect lines in remote and forested areas without first sending someone on foot.** Space data is what makes it possible:

| Step | Space data | Status |
|---|---|---|
| **Plan**: where to go | Copernicus Sentinel-2 and Sentinel-1 find where forest or ground changed near a line | **Real** (Lauri's scan, 705 km; the findings were read by an AI model, not yet by a person) |
| **Fly**: knowing where the drone is | **Galileo HAS** gives a precise position anywhere, with no ground station and no mobile coverage needed. **OSNMA** proves the signal is genuine. When Galileo is jammed or spoofed, **ALAN** keeps the drone located by matching its camera to a Copernicus map | **Simulated** |
| **Report**: what's there | The drone's photos, compared with the last pass, or close-ups of one spot | **Real** on the test site (L, 16:50): `drone.py` finds the towel and the person at 100 m, misses the backpack; 7 false alarms on flat ground. Shown in the Fly view's finding cards (H). One site, Draft |

**Decided (H, Sat 28 Nov, evening): the pitch drops Galileo.** There is no time to include it for real. In the pitch the drone reaches the site by visual navigation, ALAN matching its camera to Copernicus maps (*Simulated*). Galileo HAS and OSNMA are named only as a future improvement. The text below on HAS stays as the reasoning for that step.

**Galileo HAS and ALAN together are the capability.** HAS is the everyday position; ALAN is the backup that keeps the drone working when Galileo is jammed. ALAN doesn't need to work perfectly on Sunday, and the demo can rely on satellite positioning most of the time.

**Why HAS matters here** (Draft; each point to check):

- **Remote areas:** the corrections come from the satellites themselves (Galileo E6 signal), free, Europe-wide. No RTK base station, no mobile network. *Open: which drones or receivers can use HAS today (H3).*
- **Repeat passes** *(Draft, rewritten by L 17:15 from measurements on the real footage; `analysis/README.md`)*: comparing one real pass with itself at known offsets gives no false alarms while the passes are within 3.4 m at 100 m, a few at 7 m and many by 14 m. So this method needs the repeat within 3 to 4 % of the flying height. The team's hand-flown repeat was 5 to 16 % (picture centres a median 5 m apart, up to 16 m), which is where its false alarms come from; the towel and the person were still found. A tighter setting that could pick out low-contrast things like the backpack works only within about 1.4 m. Ordinary GNSS (2 to 5 m) is at the edge of the first limit and outside the second; HAS's 20 cm is 0.2 %. *Not shown: that the backpack is found with the tight setting. One pass, one forest, offset along the route, no change of light or frost.*
- **Findings a crew can walk straight to:** a position good to decimetres, not metres.
- **Inspection near the wires:** holding a precise orbit around one spot.
- **OSNMA:** a spoofed signal shows up instead of quietly moving the drone.

Facts already checked: HAS Initial Service since Jan 2023, Full Service targeted for 2027. OSNMA Initial Service declared Jul 2025. Sources in [tech-handover.md](tech-handover.md).

**Open:** how to explain the technology in the pitch in a minute or less (M + H).

## 3. Two use cases (Draft)

Not written down anywhere before this file.

| | **Patrol** | **Inspect** |
|---|---|---|
| When | Routine, or sent by a Plan finding | A known problem on a stretch, e.g. a reported fault |
| Flight | A long stretch along the line, higher (up to 120 m in the EU's open category), steady speed | Slow loiter around one spot at about 50 m |
| Sensor | Camera straight down; thermal later | 4K camera, zoom, good weather; a 3D model if there is time |
| Output | What changed since the last pass, with its position | Close-ups and maybe a 3D model, for the repair crew |
| Space data | Copernicus picks the stretch. Galileo HAS for repeat passes and positions. ALAN if jammed | Galileo HAS to hold position near the wires. ALAN if jammed |
| Status | Change detection **Real** on one site: 2 of 3 placed items found at 100 m (`analysis/README.md`) | **Not built** |

**Open:** which use case leads the pitch (M, after the mentors).

## 4. The product flow (Draft)

1. **Plan:** Copernicus findings on a map → the operator picks a stretch (Patrol) or a spot (Inspect) → the route is made and **put on the drone**. Findings **Real**; route and export **Not built**.
2. **Fly:** the drone flies the route; the operator sees where it is, how sure it is, where the position comes from (HAS, open service, ALAN, inertial), and what it reports as it goes. **Simulated**.
3. **Report:** findings with a photo and a precise position, or the close-ups and 3D model of one spot. **Not built** in the console.

## 5. What the Sunday demo must show (Draft)

The goal is to show that **space data makes this work possible**, not that every part is finished.

1. Plan with real Copernicus findings, checked by a person. *Real; not person-checked yet.*
2. A route made from a finding and put on the drone. *Not built.*
3. Fly: Galileo HAS and OSNMA in normal flight; jamming; ALAN keeps the drone located. *Simulated, labelled as such.* **Open (H):** the pitch now drops Galileo (section 2), but the Fly view still shows HAS as the position source.
4. Report: real changes found in today's real footage, and an Inspect close-up (3D model if time). *Waiting on footage.*
5. Every space-data claim written down honestly in `docs/space-data.md`. *Not started.*

## 6. Who owns what (Draft)

Which files each owner may change, and the generated files nobody edits by hand: Lauri's table in [`AGENTS.md`](../AGENTS.md). In short:


| | Owns | Works in |
|---|---|---|
| **H** | Product decisions, the flight, navigation (ALAN, Galileo), the Fly view, the mission simulation | `alan-vcv`, `frontend/src` (UI changes on hold until H decides) |
| **L** | Satellite analysis, Plan and Report data, drone change detection, backend | `analysis/`, `frontend/public/mock/land.json`, `frontend/public/evidence/`, drone findings |
| **M** | Product direction, mentors, pitch, submission text | the deck, `docs/space-data.md`, pitch docs |

Data passes between owners as files in an agreed format, written down in `docs/api-contract.md`.

## 7. Today

**Milestones:** 13:30 check-in (15 min, everyone) · 14:00 mentors · 19:00 check-in: the demo run once end to end on `main` · **22:00 feature freeze** · Sun morning `space-data.md` and the "APIs and libraries used" list · **Sun 12:30 submit** (hard deadline 13:00) · 13:45 pitches.

Each person keeps their own list below current. **Before starting something new, add it here first.**

### H

| | Task | By | Status |
|---|---|---|---|
| H1 | Fly: footage and notes in the shared folder (section 8) | 13:00 | `done`: six clips and the comparison results, public release [`footage-2026-11-28`](https://github.com/hulvaton/cassini-vcv/releases/tag/footage-2026-11-28) (no GPS in the footage) |
| H2 | Agree the drone-finding format with L: photo, size, position, its uncertainty → `docs/api-contract.md` | 12:00 | `todo` |
| H3 | Can we show real Galileo HAS data? A HAS-capable receiver, a public recording, or EUSPA's published performance. 30 minutes, then decide | 13:30 | `dropped`: Galileo is out of the pitch (section 2) |
| H4 | Merge the `alan-vcv` overnight branch | | `todo`, H decides |
| H5 | Inspect footage → a set of close-ups; a 3D model (e.g. OpenDroneMap) if time | 19:00 | `todo`, optional |
| H6 | Plan → route → drone: show L's flight plan (L7) in the console | | `todo`, after L7; UI changes wait for H's go |
| H7 | Fly view revision (H's brief, Sat 10:00): the patrol log is the main panel (findings as cards, events as one-line rows); the drone panel becomes a small callout by the drone (trusted / degraded / lost, source, ±m); Sentinel-2 imagery along the route on the plain map; the map tilted about 45°, facing north; fewer map layers; a 3D marker for the next inspection; the timeline kept. ALAN's ideas, not its code or look | 13:30 first version | `done`, merged into `main` on Sat afternoon together with `analysis/corridor-scan` |
| H8 | The simulated patrol keeps the Kymi–Yllikkälä stretch for now: Plan No. 026 there is marked for a close look. Revisit after the mentors | | Draft |
| H9 | ALAN on today's photos against WorldCover | | `dropped`: ALAN is the backup, and the demo may simulate it |
| H10 | The pitch's tech explanation and the demo script, with M | 19:00 | `todo` |
| H11 | The test site in the console: Sentinel-2 strip (27 Jun 2026) along 2.9 km of the 110 kV line, and a simulated patrol over it (Galileo HAS throughout, three placeholder findings, the close-look point). Open with `?view=fly&mission=espoo-110kv-test-site`. After the flight: replace the placeholders with L's real findings and positions | | `done`. Findings are *Real* since Sat afternoon: the towel, the person and the backpack from pass B at 100 m, each with a before/after close-up and a position placed from OSM tower 954776199 (no GPS in the footage; ±15 % on distances from an assumed lens). The flight itself stays *Simulated* |
| H12 | Pitch deck draft from H's narrative, for M to take over (M4): civilian framing, visual navigation, Galileo as future work, today's flight, costs from `docs/costs.md` | 20:30 | `doing`: WIP snapshot in `docs/pitch/` (20:50) for the team to use as reference; slide 7 waits for L's video |

### L

| | Task | By | Status |
|---|---|---|---|
| L1 | Fix the three text errors on `analysis/corridor-scan` and merge it into `main` | 11:00 | Merge `done` (H, 16:07). Text errors `blocked`: L has no list of the three. One found and fixed by L: the console said 704 km in one place and 705 km in another (now 705 everywhere, set by `to_console.py`). **H: which are the other two?** |
| L2 | A person checks the 10 "fly first" findings | 13:30 | `todo` |
| L3 | Write his next steps here, including the planned backend changes | before starting them | `done` 16:30: see L10–L12. No backend is planned: the console keeps reading files |
| L4 | `drone.py` ready for real footage: positions from the photos' GPS, distance to the line | 13:00 | Ready for footage: `done` 16:50 (see L10). Positions: **Not built**; the footage has no GPS, so they are by hand from a tower (H). See L11 |
| L5 | The drone-finding format with H (H2) | 12:00 | *Draft* `done` 16:30: `docs/api-contract.md` writes down H's `MissionFinding.footage` shape and which fields `drone.py` fills today. H to confirm; one open point on `sigmaM` |
| L6 | `drone.py` on today's Patrol footage → findings | 19:00 | `done` 16:50 for the 100 m pair (*Real, Draft*): 1,531 raw changes → 9 objects on flat ground; the towel (20 frames) and the person (19 frames) found, the backpack missed, 7 false alarms (frost on vegetation, each seen in 3 or 4 frames). Passes flew a median 5 m apart. Result and review sheet: `analysis/results/drone/test-site-100m/`. Naming the cut-outs with an AI model does not work at 100 m |
| L7 | Flight planner: from a finding or a known fault to a drone mission (sweep at 120 m, low pass beside each inspection point), as a QGroundControl plan. *Not flown or simulated.* | | `done` (`analysis/flightplan.py`, branch `analysis/corridor-scan`) |
| L8 | First draft of `docs/space-data.md` and the APIs list | | `done` (same branch); M to review |
| L9 | His `AGENTS.md` (ownership, generated files, data contract, git rules) and H's (planning rules) both exist: merge them into one when his branch merges | with L1 | `done` by H in the merge; checked by L 16:15, nothing lost |
| L10 | H's fixes from the real footage into `drone.py`, so the script itself finds the towel and the person | 19:00 | `done` 16:50: route-following match, 2560 px, nearby-colour test, tall check, as in H's `drone_x.py`; plus joining changes into objects across frames (new). Same boxes as H's run on the frame checked |
| L11 | `drone.py` writes findings in the `MissionFinding.footage` shape, so the test-site findings come from a script, not by hand | after L10 | `todo` |
| L12 | Proposal (*Open*): a footage finding's `sigmaM` is its own position uncertainty, not the simulated drone's 0.1 m (`docs/api-contract.md`, Open 1) | | `done`: H decided yes (28 Nov); the mission script writes half the `lineRangeM` span |
| L13 | The 60 m pair of passes: is the backpack found there? | 19:00 | `done` 17:00 (*Real, Draft*): towel found, and one dark object 0.5 x 0.4 m seen in 10 frames, the person or the backpack (**H: which?**). 32 objects on flat ground against 9 at 100 m. The AI model names the towel at 60 m ("likely a tarp or blanket"), not at 100 m. `analysis/results/drone/test-site-60m/` |
| L14 | How far apart may two passes be: one real pass against itself at known offsets (`analysis/offset_test.py`) | | `done` 17:15 (*experiment, Draft*): no false alarms up to 3.4 m, many from 7 to 14 m; a tight tolerance only within 1.4 m. The repeat-pass bullet in section 2 is rewritten from it |
| L15 | Is the drone comparison called an ML model in the pitch? Today it matches frames and compares colours, with no trained model; only the satellite picture verdicts came from an AI model. H asks L to decide | 20:30 | `todo` |

### M

| | Task | By | Status |
|---|---|---|---|
| M1 | First draft of the product direction: problem, customer, pitch line, which use case leads | 13:30 | `todo` |
| M2 | Lead the mentor interviews (questions below) | 14:00 | `todo` |
| M3 | Product direction settled after the mentors | 17:00 | `todo` |
| M4 | Deck; review L's draft of `docs/space-data.md`; numbers for Europe | 19:00 | `todo` |

**Questions for the mentors** (M2):

1. "The drone does the walk; a person goes only to the spot that needs hands." Is that right for Fingrid? They told us walking is the sensor they trust.
2. How many km a year do they walk, at what cost per km, and how long to reach a spot?
3. Which matters more: patrolling long stretches, or inspecting known problems?
4. Do they use drones or helicopters already, and with whom?
5. May we show felling declarations (national data, not space data)? Would they share their planned-works list?
6. Is finding changes once a year useful? A felling in October shows up the following June.
7. Patrols beyond sight and above 120 m need an operational authorisation. What do they know about getting one?

## 8. Today's flight (H1)

**Goals, in order:**

1. Patrol: real footage for change detection (L6).
2. Inspect: a close-up set of one spot, enough for a 3D model.
3. Twenty to thirty seconds of video for the pitch.

**Where (checked Sat 11:40 against Traficom's drone zones and Fintraffic Sky's danger areas; confirm on site with "Create a drone plan"):**

- **Not Espoo south of Niipperi:** temporary military danger area EFD569A–J (NOTAM A6651/26), ground to 1300 ft, drones and flares, active 26 Nov–4 Dec 18:00. Mankkaa is inside it.
- **Backup:** Fingrid 400 kV line in Nurmijärvi forest, about 22 km north of Otaniemi: 1 km stretch from 60.3838 N 24.8381 E to 60.3881 N 24.8222 E. 90 % forest around it (WorldCover). Helsinki-Vantaa's drone zone starts at 120 m here; a zone starting at 50 m is 2.7 km south-east.
- **Chosen (H, 11:50):** Fingrid 110 kV line, about 7 km from Otaniemi: 800 m stretch from 60.2445 N 24.8164 E to 60.2487 N 24.8281 E. 94 % forest, some houses within 350 m. Danger area 2.8 km away. Same 120 m zone.

**Patrol:** one pair of passes at 100 m, 4K video straight down, steady speed, 30–50 m to the side of the line so the corridor is in frame. No GPS log: screenshot the drone app's map at the start and end of each pass.

| | Pass A | Pass B |
|---|---|---|
| Red towel (easy) | Spot 1, in the corridor | Moved about 10 m |
| H, standing (medium) | At take-off, off the route | Spot 3, in the open |
| Black backpack (hard) | Not there | Spot 2, corridor edge |

A phone photo of each spot with the time: that's the answer key. L: run `drone.py` on full 4K frames, since the 1280 px working width hides objects under about 0.8 m² at 100 m. The alignment between the passes also measures how far ordinary GNSS drifted: the baseline Galileo HAS improves on.

**Inspect:** a slow orbit around the items at 30–40 m height, radius about 30 m, camera at about 45°, 4K. Then hover and zoom on the backpack.

**Then:** the pitch video, a notes file (drone and camera model, heights, times, what was placed where), and the original files in the shared folder.

## 9. Not this weekend

Pylon counting, a second satellite map, a radar-only scan, a new console look.

## 10. Open questions

| # | Question | Who |
|---|---|---|
| 1 | How to explain the tech in the pitch | M + H |
| 2 | Which use case leads the pitch | M, after the mentors |
| 3 | Real HAS data, or EUSPA's published performance (H3) | H: `dropped`, Galileo is out of the pitch |
| 4 | Which stretch the simulated patrol flies (Draft: Kymi–Yllikkälä, see H8) | H |
| 5 | Felling declarations in the pitch | M |
| 6 | Who owns which files: Lauri's table in `AGENTS.md` (Draft) | all |
| 7 | Lauri's backend changes: what and why (L3) | L |
