# Fable 5.2 MVP prompt (DRAFT v1)

> **Out of date since the pivot on Fri 27 Nov.** This spec is for the earlier shadow-fleet direction. Current plan: [docs/tech-handover.md](../docs/tech-handover.md).

> Before sending, fill in the `[FILL]` items. Items marked `[ASSUMPTION]` are defaults we haven't confirmed yet: change them if they're wrong.
> Data endpoints marked "verified" were tested on 27 Nov 2026.
> **Still open:** the customer (subsea owners or coastal authorities, see `docs/decisions.md` §A) and the stack (tech lead to confirm). The prompt below assumes subsea owners.

---

## Prompt starts here

You are building the working prototype for our team's entry to the 12th CASSINI Hackathon ("EU Space for Peace and Resilience"), Espoo hub. We have about 36 hours. The local submission deadline is **Sunday 29 Nov, 13:00 Espoo time**, and we pitch live at 13:45 with a 3-minute demo. Feature freeze is **Saturday 22:00**. Optimise for a demo that works reliably on a projector, and only then for breadth.

### Team

There are three of us:
- **Product lead:** the person giving you instructions.
- **AI/ML engineer:** owns the data pipelines, the detectors and the Sentinel-1 ship detection, and reviews your code.
- **Business/government lead:** owns customer interviews, the business case and the pitch.

Write code the ML engineer can read and change quickly:
- small typed modules;
- every threshold in config;
- the SAR detection isolated behind a clear interface (`detect_ships(scene) -> GeoJSON`), so the ML engineer can swap our CFAR baseline for a better model.

### Who it's for and why

**User:** the asset-security or control-room engineer at a company that owns subsea infrastructure in the Gulf of Finland: an electricity TSO (e.g. Fingrid and Elering, Estlink 1/2), a gas grid (Gasgrid, Balticconnector), or a telecom cable operator.

**Pain:** Between Oct 2023 and Jan 2026 there were at least 8 incidents in which Baltic subsea cables and pipelines were damaged, typically by dragged anchors. Old, poorly maintained vessels with weak crews are often involved, many of them linked to Russia's sanctioned "shadow fleet" (about 673 vessels on the EU list). After Estlink 2 was damaged in Dec 2024 it was out for about 6 months (650 MW), and the repair was estimated at €50–60M. Whether a given incident was sabotage or negligence, the operator pays.

**Job to be done:** "Warn me early, with few false alarms, when a risky vessel behaves dangerously over my assets, and tell me what to do. Afterwards, give me evidence I can use in a damages claim."

**What we are NOT building:** a generic public shadow-fleet map. Those already exist (Windward, NordicWarden, several open-source trackers). Our product is the **operator workflow**: the operator's own asset routes, then tuned alerts, then a recommended action, then an evidence pack. It is backed by EU space data (Copernicus Sentinel-1) so that it can see vessels that switch AIS off.

### Features, in priority order (never cut P0)

**P0. Live asset watch.** A map of the Gulf of Finland showing the protected assets with buffer corridors (default 1 nm), live AIS vessels coloured by risk score, and an alert feed.

**P0. Incident replay (the hero moment of the pitch).** Play back an anchor-drag scenario on a timeline at adjustable speed (e.g. 60x). Show exactly when each alert level fires relative to the moment the cable is damaged, and display the headline "Operator would have had N minutes."

**P1. Sentinel-1 dark-vessel sweep.** Show SAR ship detections from recent Sentinel-1 passes over the corridors, matched against AIS. Any detection near an asset with no matching AIS gets the label "dark vessel candidate".

**P1. Evidence pack.** One click on an alert exports a printable HTML/PDF containing the vessel identity, each risk factor with its points, the track, timestamps, the matched SAR scene IDs and the data sources.

**P2. Recommended action.** Each alert shows a plain-language next step, e.g. "Notify Gulf of Finland VTS; request vessel to check anchor". This is mocked only: never send real messages.

**Non-goals:** no Arctic or global coverage, no login or multi-tenancy, no real notifications, no deep models trained from scratch, no interdiction or "targeting" features, and no sensitive or classified data. The hackathon rules exclude security-sensitive applications from prizes, so keep the product civilian, defensive and de-escalatory.

### Data sources

1. **Live AIS: Fintraffic Digitraffic** (CC BY 4.0). Verified.
   - Positions: `GET https://meri.digitraffic.fi/api/ais/v1/locations`. It **requires** the headers `Accept-Encoding: gzip` and `Digitraffic-User: [FILL team name]`. It returns GeoJSON for about 1,000 vessels with `mmsi, sog, cog, heading, navStat, timestampExternal`.
   - Metadata: `GET https://meri.digitraffic.fi/api/ais/v1/vessels` (same headers). It returns `mmsi, imo, name, shipType, destination, draught`. Ship type 80–89 means tanker.
   - There is **no history API**. From startup, poll every 30–60 s (or use Digitraffic's MQTT-over-WebSocket stream if it's simple) and record everything to SQLite so we accumulate our own history over the weekend.
2. **Assets: EMODnet Human Activities WFS** (open). Verified.
   - `https://ows.emodnet-humanactivities.eu/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=emodnet:pipelines&outputFormat=application/json&bbox=59,22,60.8,30.5,urn:ogc:def:crs:EPSG::4326` returns Balticconnector, Nord Stream 1 and 2, plus small coastal pipes. Keep only the named ones.
   - EMODnet's power and telecom cable layers have **no features in the Gulf of Finland**. Create `data/assets_manual.geojson` with **approximate** routes for Estlink 1, Estlink 2, C-Lion1 and the Helsinki–Tallinn telecom cables, drawn from public maps, and label them "approximate route" in the UI. Product story: real customers upload their own as-laid routes, which stay private.
3. **Sanctioned / shadow-fleet vessels.** Write `scripts/fetch_sanctions.py`. It should pull EU-listed vessel IMO numbers (OpenSanctions vessel data, CC BY-NC, which is fine for a non-commercial demo, or the official EU list), write `data/sanctioned_vessels.csv`, and match on IMO, falling back to MMSI and then name. Commit a seed CSV so the app runs even if the fetch fails.
4. **Copernicus Sentinel-1 GRD** (IW, VV+VH) through the Copernicus Data Space Ecosystem: either the Sentinel Hub Process API (OAuth client credentials in `.env`) or openEO. Sentinel-1C and 1D give roughly daily revisits. SAR data arrives hours after acquisition, so **it is not the real-time trigger**: it is the dark-vessel sweep and the evidence.
5. **Replay data.** Free historical Baltic AIS isn't available. Build the replay from `data/scenarios/*.csv` (mmsi, timestamp, lat, lon, sog, cog, heading, navStat), with the scenario parameters in YAML: vessel profile, route, anchor-drag start, drag speed and length, damage time. Write a generator that produces a realistic track, inserts it among real recorded background traffic, and calls the result a **"Reconstructed scenario, inspired by the Dec 2024 Estlink 2 incident"**. Make the label impossible to miss in the UI. `[FILL]` Add real historical tracks later if we find a source (e.g. the Global Fishing Watch API, non-commercial).

### Detection logic

Put every threshold in a single `config.yaml`.

**Risk score (0–100, explainable).** Each factor lists its points:
- on the EU sanctions / shadow-fleet list
- tanker type
- vessel age, if known
- flag, from a configurable list of high-risk flags
- AIS gap longer than 30 min in the last 24 h
- position-integrity flags

**Behaviour detectors** (evaluated near assets, except the anchor-drag signature, which runs everywhere so we can warn *before* the ship reaches a cable):
- **Corridor approach / entry:** the vessel is inside the buffer, or projected to enter it within 15 min.
- **Anchor-drag signature:** anywhere in the area **and** SOG between 0.5 and 6 kn for more than 10 min **and** at least one of the following (if the projected track crosses an asset, raise a WARNING with an ETA; inside the buffer, raise CRITICAL):
  - navStat = 1 (at anchor) while moving
  - SOG has dropped well below the vessel's own previous-hour mean
  - heading and COG diverge by more than 30°

  Also report the distance travelled along the corridor.
- **Loitering:** inside the buffer with SOG below 2 kn for more than 30 min.
- **AIS gap near asset:** no message for more than 15 min from a vessel that was inside or approaching the buffer.
- **Position integrity (GNSS jamming/spoofing is common in the Baltic):** implied speed above 40 kn, or a jump of more than 5 nm between consecutive fixes.

**Alert levels:** WATCH, WARNING and CRITICAL, derived from the risk score combined with behaviour. Every alert needs a one-line plain-language reason, e.g. "EU-listed tanker moving at 3.1 kn with anchor-down status across Estlink 2 for 14 min."

**SAR detection:**
- Work on a Sentinel-1 sigma0 VV (dB) subset around the corridors.
- Apply a land mask, run CA-CFAR or an adaptive threshold, take connected components, and output centroids with an approximate length. Drop tiny blobs.
- Interpolate AIS positions to the acquisition time and match within 1 km. Unmatched detections inside 5 km of an asset become dark candidates.
- Precompute 1–3 recent scenes into GeoJSON that keeps the scene ID and acquisition time, and provide `scripts/run_sar.py` to recompute.

**Tests:** cover the detectors using small synthetic tracks: one normal transit, one anchor drag, one AIS gap and one spoof jump.

### UX

The app is an operator console, not a hobby map:
- **Left:** the alert feed, with severity, time and a one-line reason.
- **Centre:** a MapLibre GL map on a **light** basemap (dark UIs wash out on projectors). Use OpenFreeMap when online and fall back to a bundled Gulf of Finland coastline GeoJSON when offline. Show assets as strong blue lines plus their buffers, vessels as risk-coloured markers, and an optional SAR layer.
- **Right:** the selected vessel's card: name, IMO, flag and type, the risk breakdown, the last 2 h of track, the recommended action and an "Export evidence" button.
- **Top:** a Live / Replay toggle, with a timeline scrubber in Replay. Show the age of the data ("AIS updated 12 s ago", "Sentinel-1 pass: 28 Nov 05:12 UTC").

It must be readable on a 1920×1080 projector, so use large type and calm colours, with red reserved for CRITICAL. Show attribution in the footer: "Contains modified Copernicus Sentinel data [year]", EMODnet, and Fintraffic / Digitraffic (CC BY 4.0).

### Tech

`[ASSUMPTION]` The default stack, which our ML engineer may change:
- **Backend:** Python 3.11 with FastAPI. It runs the AIS poller and recorder into SQLite, the detectors, a REST API, and SSE for live updates.
- **Frontend:** React, Vite, TypeScript, MapLibre GL and Tailwind.
- **Run:** a single command (`make dev` or `docker compose up`), with a `.env.example`.

**Offline demo mode is mandatory:** with cached AIS, assets, sanctions and SAR GeoJSON, the whole demo must run without internet, because venue Wi-Fi can fail during the pitch.

### Milestones (build M1 end to end before anything else)

1. **M1:** data ingestion (Digitraffic, EMODnet plus the manual assets, sanctions) and a map showing live vessels, assets and sanctioned-vessel highlighting.
2. **M2:** risk score, detectors, alert feed, scenario generator and Replay mode.
3. **M3:** the SAR pipeline (precomputed) and the dark-candidate layer.
4. **M4:** the evidence pack, the recommended action and polish for the projector.

If time runs short, cut P2 first and then the evidence pack. Never cut Live, Replay or the alerts.

### The demo the app must support (3 minutes)

1. **Live:** "The Gulf of Finland right now: N vessels, M of them on the EU sanctions list, and these are the assets we protect."
2. **Replay:** at 60x, WATCH fires, then WARNING, then CRITICAL anchor drag, then the cable damage marker. "Operator would have had N minutes."
3. Click the vessel to show the explainable risk breakdown, then export the evidence pack.
4. Toggle the Sentinel-1 layer to show the latest pass with one dark-vessel candidate near an asset.

### Honesty rules

- Never present synthetic or reconstructed data as real.
- Never claim accuracy we haven't measured.
- Always show where data came from and how old it is.
- If an API doesn't work as described here, tell me, use the fallback, and move on.

### Deliverables

- The repo with the app, `scripts/`, `tests/` and seed data.
- `README.md` covering setup, data sources and licences, an architecture diagram in mermaid, and limitations.
- `docs/space-data.md`: how we use Copernicus Sentinel-1 and EMODnet, plus a Galileo roadmap (OSNMA-authenticated positions, to strengthen AIS integrity against Baltic GNSS spoofing). The team will paste this into the submission form.

Start by proposing the file tree and a 10-line plan. Then build M1. Only ask me questions when you're truly blocked; otherwise pick sensible defaults and list them at the end of each milestone.
