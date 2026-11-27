# Tech lead checklist

> **Replaced by [tech-handover.md](tech-handover.md) after the pivot on Fri 27 Nov.** Kept for reference only.

Welcome aboard. The product lead is already building the **frontend on mock data**. Your area is `backend/` and `scripts/`: data, detectors and Sentinel-1 ship detection.

> **Everything is subject to change until the mentors validate it,** including who the customer is. Some work is safe to start now because we need it whichever way that goes: the AIS recorder, the asset geometry, sanctions matching, Sentinel-1 ship detection and offline mode. Keep the detectors and alert wording easy to change.

## 1. Get set up (about 15 min)

- [ ] Accept the GitHub invite to `hulvaton/cassini-vcv` and clone the repo.
- [ ] Read the [README](../README.md), the [research brief](research-brief.md) and the **Tech** and **Detection logic** sections of the [build prompt](../prompts/fable-mvp-prompt.md).
- [ ] Run the three curl commands in [data-sources.md](data-sources.md) to see the live data.
- [ ] Create a **Copernicus Data Space Ecosystem** account plus a Sentinel Hub OAuth client, which you need for Sentinel-1. Ask the organisers what CDSE resources or quota the hackathon provides.
- [ ] Set up Claude Code and choose **Fable 5.2** for building.

## 2. Agree with the product lead (about 30 min, together)

- [ ] **Stack:** confirm or change the default (Python 3.11 + FastAPI + SQLite). Changing it only affects you.
- [ ] **API contract:** sign off the data formats the frontend is built on (vessels, alerts, assets, SAR detections, replay frames), the endpoints and the live-update channel (SSE or WebSocket). Write it down as `docs/api-contract.md`.
- [ ] **Folder ownership:** you have `backend/` and `scripts/`; the product lead has `frontend/`. Neither agent edits the other's folder.
- [ ] **`CLAUDE.md`:** write the shared rules for both agents (stack, folder ownership, the contract, honesty rules, offline demo mode).
- [ ] **Detection thresholds:** sanity-check the defaults in the prompt.
- [ ] **Git:** commit small changes straight to `main`, pull before every agent task, and never leave `main` broken.

## 3. Build in this order

- [ ] **Start the AIS recorder first.** It polls Digitraffic every 30–60 s and writes to SQLite. Digitraffic has no history API, so every hour it isn't running is history we lose for good. Run it somewhere that won't go to sleep.
- [ ] **Assets:** EMODnet pipelines, plus hand-drawn approximate GeoJSON for Estlink 1/2, C-Lion1 and the Helsinki–Tallinn telecom cables.
- [ ] **Sanctions:** fetch the EU-listed vessel IMO numbers, match them against AIS metadata, and commit a seed CSV.
- [ ] **Endpoints:** implement them to match the contract, so the frontend can switch from mock data to live data.
- [ ] **Risk score and detectors:** corridor entry, anchor drag, loitering, AIS gap and position integrity, with unit tests on synthetic tracks.
- [ ] **Replay scenario generator:** reconstructed and **clearly labelled** as such.
- [ ] **Sentinel-1:**
  - [ ] Pick 1–3 recent scenes over the Gulf of Finland.
  - [ ] Implement a CFAR baseline behind `detect_ships(scene) -> GeoJSON`.
  - [ ] Match detections to AIS, precompute the results and commit the GeoJSON.
  - [ ] If time allows, improve on the baseline with ML.
- [ ] **Offline demo mode:** the whole demo must run from cached data without Wi-Fi.

## 4. Deadlines (Espoo time)

- [ ] **Sat 14:00:** join one or two mentor interviews if you can. Team quality is ⅓ of the score.
- [ ] **Sat 22:00:** feature freeze.
- [ ] **Sun morning:** write `docs/space-data.md` and the "APIs / libraries used" list for the submission form.
- [ ] **Sun 12:30:** submit. The hard deadline is 13:00, and pitches start at 13:45.
