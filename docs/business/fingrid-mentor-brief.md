# Fingrid mentor brief for Team VCV

Nov 28, 2026 · @Miska

Fingrid's technology director confirmed the case: they need cheap, clear visibility of what changes near their lines between inspections, at about €20–30 per km a year. This brief is what the team builds and pitches toward today. The full numbers are in the [VCV business case](https://claude.ai/artifact/LNEeggagGmQeCRXtfKrtjK).

| When (Helsinki) | What |
| --- | --- |
| Sat 13:30 | Check-in |
| Sat 19:00 | Full demo run |
| Sat 22:00 | Feature freeze |
| Sun 12:30 | Submit |

## Problem

The gap is what happens between inspections, not the inspections themselves.

- Fingrid walks its \~15,000 km of lines on a risk-based cycle of up to 3 years. The optimal would be inspection 1–2 times a year, but walking that often isn't cost-effective.
- Fingrid must know what is on its lines at all times: structures built under a line (110 kV clearance is about 5.9 m), or people climbing on towers.
- Helicopter inspection was dropped in 2005. No satellite service is in use today.
- Collapsed towers already show up in grid systems. Catching a change before it causes damage counts as proactive.

## What Fingrid tried

- A satellite pilot with 30–50 cm imagery came to about €100 per km a year, or €1.5M a year. Far too expensive: "if we spend €10M, Finns pay €10M."
- Open satellite data is too coarse on its own. Season changes, like grass turning brown, cause false alarms.

## Business

Good enough and cheap wins: "An 80% solution at €20 beats a 100% solution at €100. We look for the most suitable, not the best."

- **Price:** Fingrid finds about **€20–30 per km a year** acceptable. Our working price is now **€30 per km a year** (*Draft*).
- **Added cost, not a replacement:** it buys "a bit more knowledge, a bit less risk". Walking continues.
- **Who does the work:** Fingrid has no field staff. Contractors do all field work.
- **Biggest warning:** satellite services can be sold from anywhere, so the same concept becomes a price war. Similar solutions exist, for example LiveEO. Differentiation is key (*Open*: our answer is drone close-ups with precise Galileo positions, not satellite pictures alone).

## Product needs

Fingrid wants findings an expert can act on, not footage to watch.

- **Findings, not footage:** a map with problem spots coloured by risk, plus a close-up image to verify each one.
- **Clarity, not 24/7 monitoring:** no round-the-clock watch is needed, but enough clarity on the changes happening around the lines. It is an expert review tool.
- **Missions:** sparse scheduled missions, more often in risk areas, plus on-demand missions.
- **Built structures first:** construction and structures near lines, not vegetation. Trees cause few faults on the big lines; vegetation is more a distribution-grid issue.
- **Season:** most activity happens in the snow-free season.

## Tech requirements for the team

For 19:00, show one job working end to end: a changed object in real footage becomes a positioned finding on the map, with a close-up, then the Inspect orbit. This split is *Draft* until L and H confirm it in the plan.

**Must have for the 19:00 demo**

1. **Change detection on built things:** a new structure, construction, machinery or activity near the line. Not vegetation.
2. **Precise location for every finding:** a Galileo HAS position tied to the line and tower, plus distance to the line (110 kV clearance is about 5.9 m).
3. **Findings, not footage:** each finding carries a close-up image to verify it. No long video for the user.
4. **Map view for an expert:** findings coloured by risk, with confirm or reject on each, and a choice to send a contractor.
5. **Inspect orbit:** a close 50 m loiter around a known finding.

**Should have (pitch it, build if time allows)**

- **Robust against season changes:** detect shapes and objects, not colour differences, so brown grass or snow doesn't trigger alerts.
- **Mission planning:** sweeps 1–2 times a year, more often in risk areas, plus on-demand missions. Copernicus data ranks risk areas and plans routes.
- **Hardware-agnostic:** runs on drones the customer or a contractor already has, including drone-in-a-box, at about 100–200 km per flight.
- **Cheap to run:** processing and data costs that fit €20–30 per km a year.

**Out of scope this weekend**

- More detection classes. The jury wants proof the concept works, not breadth.
- Vegetation detection.
- Paid high-resolution satellite imagery.
- 24/7 monitoring or alarms.

## Drones and regulation

- Fingrid plans a drone-in-a-box pilot next year, already tested at substations.
- Commercial drones do 100–200 km per flight. Hardware is "trivial"; the value is the operating concept and the detection software.
- No plans for no-fly zones over lines, and they would be unenforceable anyway.

## Europe

- Detection needs are similar across Europe. Central Europe also has ground movement and landslides.
- Australia has very remote lines.

## Hackathon guidance

- Keep the scope tight. Show that the core technology works, not everything it could detect.
- The jury wants a clear concept plus some proof it could work in practice.
- The mentor called the Fingrid case a good one.
