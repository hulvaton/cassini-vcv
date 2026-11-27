# Ankkuri frontend

The operator console. React + Vite + TypeScript + MapLibre GL.

## Run it

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:5173.

- Add `?offline` to the address to force the saved AIS snapshot instead of the live feed. Use this if venue Wi-Fi is bad.
- Nothing on the page needs the internet except the live AIS feed. The chart, fonts and labels are bundled.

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
