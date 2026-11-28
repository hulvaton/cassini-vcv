# Line patrol console (frontend)

The operator console for drone patrols along power lines. React + Vite + TypeScript + MapLibre GL.

## Run it

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:5173. Everything runs offline: the map, fonts, line routes and the mission are bundled files.

- `?view=fly` opens straight on the Fly view.
- `?sea` opens the earlier shadow-fleet console (kept for reference; its notes are further down).

## The two views

| View | What it shows | What is real |
|---|---|---|
| **1 Plan**: where to fly first | Power lines and the stretches flagged for a patrol, ranked by a priority score | Line routes, roads and towns: real (OpenStreetMap). Findings: **real** Copernicus results since 28 Nov, written by `analysis/to_console.py`; see `analysis/README.md`. Each one shown was looked at by a person |
| **2 Fly**: the patrol | A replay of one patrol along 20 km of the Kymi–Yllikkälä 400 kV line: the drone's position and its uncertainty, where it comes from (Galileo HAS, Galileo open service, ALAN, inertial only), Galileo authentication, the link to the operator, and what the drone reports and when | The line route: real. The position and its uncertainty: computed by ALAN's navigation filter (`nav_core.eskf`) on a simulated flight. Jamming, spoofing, link gaps and the three findings: **scripted**. ALAN's fixes: **modelled** at the rate the satellite-only test measured |

Open Plan, select the finding on the patrol's stretch (No. 026 since the real findings went in) and press **Fly this stretch**. Space plays and pauses the patrol. Esc clears the selection.

## Patrol data

- `public/mock/mission.json`: written by `experiments/e51_patrol_mission.py` in the `alan-vcv` repo (branch `overnight/satellite-only-test`). Its format is the draft in `src/types.ts` (Mission) and in `docs/tech-handover.md`; the tech lead owns it.
- `public/mock/land.json`: rebuild with the mission, so the Plan view's top flag sits on the mission's stretch:

```bash
node scripts/build-land-mock.mjs --lines <overpass-lines.json> --context <overpass-context.json> --mission public/mock/mission.json
```

The Overpass queries are at the top of the script. The context for the mission area (towns and roads around Lappeenranta) came from a second query over 60.55–61.15 N, 26.95–28.6 E.

- `public/imagery/<missionId>.png` and `public/mock/route-imagery.json`: the Sentinel-2 picture laid along the route in the Fly view (**Real**: one Copernicus Sentinel-2 L2A scene, 22 Jun 2026, read from Earth Search on AWS, no account). Rebuild with any Python that has rasterio, pyproj, shapely, pillow and pystac-client:

```bash
python scripts/build-route-imagery.py --scene S2B_35VNH_20260622_0_L2A
```

Patrol code: `src/PatrolApp.tsx`, `src/components/Patrol.tsx` (patrol log, the drone's box on the map, the map key, the replay bar), `src/lib/mission.ts`, the mission layers in `src/components/ChartView.tsx`.

---

# The earlier sea console (`?sea`)

## Where the data comes from

All data loading is in `src/api.ts`. For vessels it tries, in order:

1. the Ankkuri backend, if `VITE_API_URL` is set (for example `VITE_API_URL=http://localhost:8000 npm run dev`)
2. Fintraffic Digitraffic, called straight from the browser (live, with interim scoring)
3. the saved snapshot in `public/mock/vessels.json`

Assets, radar detections and the replay scenario come from the backend when `VITE_API_URL` is set, and from `public/mock/` otherwise.

`src/types.ts` is the **draft API contract**. The backend should return these shapes from `/vessels`, `/alerts`, `/assets`, `/sar` and `/scenarios/:id`.

## What is real and what is not

| Thing | Status |
|---|---|
| Vessel positions in Live | Real, from Digitraffic (or a real saved snapshot) |
| Risk scores in Live | Interim: tanker +15, stated destination is a Russian port +15. No sanctions list yet |
| Balticconnector route | Real, from EMODnet |
| Estlink 1 and 2, C-Lion1, Helsinki–Tallinn cables | Approximate, hand-drawn |
| Replay scenario and its vessel | Synthetic. Always labelled "Reconstructed scenario" |
| Sentinel-1 detections | Mock. Labelled as sample detections |
| Live warnings | None until the backend runs the detectors |
| Land view: 400 kV line routes, roads, towns | Real, from OpenStreetMap |
| Land view: findings ("where to walk first") | Samples written by hand. Labelled as such. No radar pipeline exists yet |

## Rebuild the mock data

```bash
npm run mock:build
```

This refetches the AIS snapshot and Balticconnector, and regenerates the scenario and the sample radar detections. The scenario's parameters (route, speeds, how far before the cable the anchor starts to drag) are at the top of section 5 in `scripts/build-mock-data.mjs`.

The land view's data is built separately, from two OpenStreetMap exports (the Overpass queries are at the top of the script):

```bash
node scripts/build-land-mock.mjs --lines /path/to/lines.json --context /path/to/context.json
```

The sample findings are defined in `SPECS` in that script.

To rebuild the coastline too, download Natural Earth's `ne_10m_land.geojson` and pass it in:

```bash
node scripts/build-mock-data.mjs --ne /path/to/ne_10m_land.geojson
```

## Where things are

```
src/copy.ts            every word on screen
src/types.ts           data shapes (draft API contract)
src/api.ts             data loading and fallbacks
src/lib/risk.ts        interim risk scoring
src/components/        Masthead, AlertFeed, ChartView, SidePanel, ReplayBar, EvidenceSheet, Land
src/styles.css         the whole look (see ../DESIGN.md)
```

Keys: Space plays or pauses the replay. Esc clears the selection or closes the evidence page.
