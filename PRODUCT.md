# Product

<!-- impeccable:product-schema 1 -->

> **Out of date since the pivot on Fri 27 Nov.** This describes the earlier shadow-fleet direction and is kept for reference until we rewrite it for the power-line product. Current plan: [docs/tech-handover.md](docs/tech-handover.md).

> Everything here is a working assumption until hackathon mentors validate it (see `docs/decisions.md`). Items marked **(hypothesis)** have not been confirmed by a real customer.

## Platform

web

## Stack

React + Vite + TypeScript + MapLibre GL in `frontend/`, confirmed by the product lead on 27 Nov 2026. The backend stack is the tech lead's decision (default: Python + FastAPI + SQLite).

## Users

- **Daily user (hypothesis):** the security duty officer or the 24/7 control room at a company that owns subsea infrastructure in the Gulf of Finland (an electricity TSO, a gas grid, a telecom cable operator). They receive an alert and decide whether to escalate.
- **Buyer (hypothesis):** the head of security, or the owner of the interconnector assets.
- **After an incident (hypothesis):** the asset manager and legal, who need evidence for a damages claim.
- **First audience, confirmed:** the jury and mentors at the 12th CASSINI Hackathon in Espoo, who see the product on a projector during a 3-minute live pitch on 29 Nov 2026.
- **Open:** the customer may change to coastal authorities (Border Guard, VTS) after mentor interviews.
- **Open:** a land version for owners of power lines ("where to walk first") exists as a mock, after Fingrid's feedback on 27 Nov. See `docs/mentor-notes.md`.

## Product Purpose

Warn the owner of a subsea cable or pipeline early, with few false alarms, when a risky vessel behaves dangerously over their asset. Tell them what to do, and afterwards give them evidence they can use in a damages claim. Success in the demo: the audience sees an anchor-drag scenario replayed and understands how many minutes of warning the operator would have had.

## Positioning

A public shadow-fleet map already exists several times over. This product is the operator's workflow: the operator's own asset routes, alerts that explain themselves, a recommended action, and an evidence pack. Live AIS is the real-time trigger. Copernicus Sentinel-1 radar finds vessels that have switched AIS off and supplies evidence.

## Operating Context

- The operator cannot stop a ship. They escalate to Fintraffic VTS (which can radio the ship) and the Border Guard.
- Area: the Gulf of Finland only.
- Assets: Estlink 1 and 2 (power), Balticconnector (gas), C-Lion1 and the Helsinki–Tallinn telecom cables.
- The demo must run without internet, because venue Wi-Fi can fail.
- The screen is shown on a 1920×1080 projector in a lit room.

## Capabilities and Constraints

- Two modes: Live (current AIS) and Replay (an anchor-drag scenario on a timeline).
- Alert levels: watch, warning, critical. Every alert carries a one-line plain-language reason.
- Risk score from 0 to 100, with each factor and its points listed.
- Sentinel-1 detections are a layer and evidence, never the real-time trigger (roughly daily passes, data arrives hours later).
- Recommended actions are shown only. The product never sends real messages.
- Civilian, defensive and de-escalatory. Open data only. The hackathon rules exclude security-sensitive applications from prizes.
- Honesty rules: never present synthetic or reconstructed data as real; always show where data came from and how old it is; never claim accuracy that has not been measured.
- No historical AIS exists for the real incidents, so the replay is a reconstructed scenario and must be labelled as one.
- Not in scope: login, multi-tenancy, mobile layout, the Arctic.

## Brand Commitments

- Working product name: **Ankkuri** (Finnish for "anchor"). Team: VCV (Vice City Vibers). Both may change.
- Light theme, chosen for projector legibility.
- All interface wording lives in one file, so it can be reworded if the customer changes.

## Evidence on Hand

- Real: live AIS from Fintraffic Digitraffic (CC BY 4.0); the Balticconnector route from EMODnet; public figures on Estlink 2 (650 MW out for about 6 months, repair estimated at €50–60M) and at least 8 Baltic cable or pipeline incidents between Oct 2023 and Jan 2026. Sources are in `docs/research-brief.md`.
- Approximate: routes for Estlink 1 and 2, C-Lion1 and the telecom cables are hand-drawn and must be labelled approximate.
- Synthetic: the replay scenario and its vessel; the sample Sentinel-1 detections until the backend supplies real ones.
- Absent, do not invent: customers, pilots, testimonials, prices, detection accuracy, a connected sanctions list.

## Product Principles

1. The alert is the product; the map is its context.
2. Every alert explains itself in one sentence a non-specialist can read aloud.
3. Show provenance and age for every piece of data.
4. Calm by default: red is reserved for a critical alert.
5. De-escalate: recommend a call, never a confrontation.

## Accessibility & Inclusion

Readable from the back of a room on a projector: large type, strong contrast, and no meaning carried by colour alone (alert levels also carry a word).
