# VCV pitch deck: content and speaker notes

Snapshot taken 28 Nov 2026, about 19:40 Helsinki time, from the team's Slides deck (https://claude.ai/artifact/Bu8G2vcSHPxH9EsB2smsS6). Status: *Draft*. The live deck is the source. Max 3 minutes, no live video.

Images: the drone on slide 3 is in [drone-illustration.png](drone-illustration.png) (AI-generated illustration supplied by Miska, background removed). The cover photo (licence unchecked) and team portraits are left out.

> Section: Who we are and what we use: EU space data for the grid.

## Slide 1: cover

### On the slide

- [Image: A fixed-wing drone flying over smoke from a wildfire]
- CASSINI HACKATHON FINLAND 2026
- ALAN
- Challenge #2 · Space-enabled crisis response and civil resilience
- Local challenge #4 · Resilient Finland

### Speaker notes

Cover. Product name: ALAN. Shown while we walk up; no script needed. Photo: Quantum Systems Vector in flight (manufacturer’s image; check the licence before publishing).

> Section: The problem: Europe’s grid is checked on foot, and satellites alone are too coarse and costly.

## Slide 2: problem

### On the slide

- THE PROBLEM
- 11M km
- of power lines in the EU
- €584bn
- to be invested in Europe’s grid by 2030
- €800M
- the cost of one day of blackout, Spain and Portugal, April 2025
- TODAY’S PRACTICE, AND WHY IT FALLS SHORT
- On foot
- Slow, manual, and covers little ground
- Helicopters
- Costly and weather-bound
- Satellites
- Too costly for what they show: over €100 per km

### Speaker notes

About 40 seconds.
Say first (not on the slide): “The most trusted sensor on Europe’s grid is still a pair of boots.”
“The EU has 11 million kilometres of power lines, and 584 billion euros will be invested in them by 2030. When the grid fails, society pays: one day of blackout in Spain and Portugal cost up to 800 million euros. Today, lines are checked on foot: slow, manual, a small stretch at a time. Helicopters are costly and grounded by weather. Satellites cost over 100 euros a kilometre for what they give. What’s missing is eyes on the line between visits, on demand and to the metre.” → next slide.

Sources: 11M km and €584bn: EU Action Plan for Grids (European Commission, Nov 2023). €800M: Spain’s government estimate of the April 2025 blackout (industry says up to €4.5bn); that blackout was a system failure, not line damage, so use it for scale only. Walking cycle, helicopters dropped 2005, and the €100/km satellite pilot: Fingrid mentor interview, 28 Nov.
No sourced figure exists for the total value of Europe’s grid assets; €584bn is the investment figure. Another sourced option: about 30% of Europe’s grid is over 40 years old (Gabelli research).

> Section: The solution: space-enabled onsite awareness, and how it works (Plan, Fly, Report).

## Slide 3: product

### On the slide

- THE SOLUTION
- Space-enabled on-site awareness.
- [Image: VTOL fixed-wing drone with a cut-away fuselage showing the AI computer, and a camera gimbal under the nose]
- ANALYSIS
- On-board AI analysis
- Compares each pass with the last and pins every change to a position
- DATA IN
- Copernicus Sentinel
- Pinpoints the focus areas and maps the route there
- SENSOR
- EO/IR camera gimbal
- Zoom and thermal camera on a 3-axis gimbal films the corridor
- FLIGHT
- Autonomous drone
- Takes off vertically and flies the mapped route on its own

### Speaker notes

About 20 seconds.
“This is ALAN. Copernicus Sentinel pinpoints where to look and maps the route there. The drone flies that route on its own, the camera films the corridor, and our AI compares it with the last pass and pins each change to an exact spot. Space data in, positioned findings out.”

Drone image: AI-generated, supplied by Miska (28 Nov 19:01), background removed; label it as an illustration if asked. Benchmark for dimensions: JOUAV CW-15 (3.54 m span, 2.06 m long, 61 km/h cruise, 3 kg payload, EO/IR/LiDAR gimbals), DeltaQuad Evo (2.69 m, 60 km/h), Quantum Systems Trinity Pro (2.39 m, 5.75 kg).
On-board AI is the target design: today the detection runs on the ground after the flight.
Status: Sentinel scan Real (705 km); camera footage Real (test site); Galileo dropped from the pitch (Miska, 28 Nov 18:37); autonomous route flight Simulated in the console; AI change detection Real on the test site, runs on the ground after the flight, not on board.

## Slide 4: solution

### On the slide

- THE PROCESS
- We don’t send pictures. We send findings.
- 01
- Plan
- Copernicus Sentinel
- Pinpoints focus areas and maps the route there
- 02
- Fly
- Autonomous drone
- Flies the mapped route to the site on its own
- 03
- Report
- AI detection
- Flags only what’s new since the last flight
- 04
- You decide
- The operator
- An expert confirms each finding and sends a crew only where needed
- [Sentinel map of the line]
- [Drone in flight]
- [Detected change]
- [Finding on the map]

### Speaker notes

About 40 seconds.
“So we built the in-between. Plan: Copernicus Sentinel pinpoints where the ground near a line has changed and maps the route there. Fly: an autonomous drone flies that route on its own. Report: our AI change detection compares it with the last flight and flags only what’s new: a structure, a dig site, stored goods under the wires. The operator gets a map of findings, each with a close-up, and decides where to send a crew. We don’t send pictures. We send findings.”

Status: Sentinel scan is real (705 km), Fly is simulated in the console, Report tested on synthetic objects; pictures of the real process come after tonight’s demo.

> Section: Use cases, and Fingrid’s challenge as this weekend’s case.

## Slide 5: usecases

### On the slide

- USE CASES
- Any emergency. Any anomaly.
- Critical infrastructure
- Power lines, pipelines, rail
- Rescue services
- Burning buildings, landslides, missing persons
- Storm response
- Which line to fly first after a storm
- Future: border monitoring
- The same corridors, a different owner
- THIS WEEKEND: FINGRID’S CHALLENGE
- [Still from today’s flight over the 110 kV line near Otaniemi, with a changed object marked as a positioned finding]

### Speaker notes

About 35 seconds.
“The same Plan, Fly, Report works anywhere you need fast, precise eyes on the ground: pipelines, rail, rescue services looking for a missing person or mapping a landslide. This weekend we took on Fingrid’s challenge. Today we flew a real 110 kV line near Otaniemi, and here’s what the software found.”

Footage still: Real once today’s flight is processed. Border monitoring kept as a future application only (hackathon rule 8.8: security-sensitive uses are excluded from prizes, so don’t dwell on it).

> Section: The business: price, cost, market and growth.

## Slide 6: business

### On the slide

- THE BUSINESS
- Covering 100 km of line
- COST
- TIME
- Satellite image
- €2,800
- 1–3 weeks
- waiting for a clear sky
- Helicopter
- €2,300
- 1.5 hours
- 60–80 km/h, flight only
- On foot
- €1,500
- 3 working days
- 2 people at 4 km/h
- ALAN
- €355
- 1 h 40 min
- one drone, or 10 min with ten
- Draft · published prices and wages; speeds are our estimates
- 1 km a minute
- The drone flies at 60 km/h. A crew on foot covers about 4 km an hour.
- 50,000 km a year
- from one fleet of 10 drones, 25 minutes a day each, 200 flight days a year
- €3.3bn a year
- Europe’s market for line inspection and maintenance, plus pipelines

### Speaker notes

About 35 seconds.
“Take 100 kilometres of line. A satellite image of it costs about 2,800 euros, and you wait weeks for a clear sky. A helicopter flies it in an hour and a half, for about 2,300 euros of flight time alone. A crew on foot needs three working days and about 1,500 euros. We fly it in under two hours for 355 euros, or in ten minutes with ten drones. One fleet flies 50,000 kilometres a year, in a market worth 3.3 billion euros a year in Europe.”

100 km comparison: helicopter 100 km ÷ 70 km/h ≈ 1.4 h × about €1,600 an hour ≈ €2,300, flight time only (no transit to the line, no mobilisation, no data processing); satellite 100 km² (a 1 km wide strip) × €28, cloud wait is typical for new tasking in Finland, not quoted; on foot 100 ÷ 4 km/h = 25 h ≈ 3 eight-hour days × 2 people × €30; ALAN 100 min × €3.55. Excludes transit and travel for all.

Numbers (all Draft; USD at €0.87):
- ALAN: €3.55 per flight minute = €213 an hour, 1 minute = 1 km at 60 km/h (docs/costs.md, H, 28 Nov 17:50: one fleet of 10 drones at full use, fixed €149k with 3 people at €30k, core team flies; €4.88 with hired operators). Per km of line this holds one way with a pickup; out and back doubles it.
- 50,000 km a year = 10 drones × 25 min a day × 200 flight days (docs/costs.md), over three times Fingrid’s 14,600 km.
- Helicopter cost per hour: €700–1,300 per flight hour for line work in Finland (Energiateollisuus / Reneco report "Lentorobotit sähköverkon tarkastuksissa", 2014; Fingrid was among those interviewed); about €900–1,600 in today's money (our inflation estimate). The same report puts Finnish utilities' helicopter spending at about €5–8M a year. Cross-check: Airbus H125 about $2,600 (≈ €2,250) per hour all-in at 200 hours a year (CRAFT estimate, US, 2026).
- Helicopter speed: 60–80 km/h for periodic imaging in Finland (same 2014 report); Terna (Italy, 2024) flies infrared inspections at about 60 km/h and LiDAR at 80–90 km/h, and one helicopter covers about 240 km a day; HAI patrol guide (US): 20–70 knots (37–130 km/h), 20 knots or less for detailed patrol.
- All-in per km (vendor claim, Canada 2026, unsourced): helicopter patrol $120–200/km including mobilisation and crew, i.e. about €10,000–17,000 for 100 km. If asked, our €2,300 is the low end: flight time only.
- No published Fingrid helicopter price found. Fingrid dropped helicopter patrols in 2005 (Fingrid mentor, 28 Nov).
- Satellite: Maxar/Vantor 30 cm new tasking $32.50/km² (archive $25.50); Airbus Pléiades Neo 30 cm $32.50 new; 50 cm from $12.50 (LandInfo price list, May 2024). Minimum order 25–100 km². One image, no analysis; Fingrid’s satellite pilot came to about €100/km a year.
- On foot: power line technician in Finland, €3,879 a month (Statistics Finland via Duunitori, 2024); with about 25% employer costs over 160 hours ≈ €30 an hour. Two people at 4 km/h (Miska’s estimate for a close look) ≈ €15/km, labour only (no vehicle or travel).
- Price to Fingrid: €30 per km of line a year (agreed with the Fingrid mentor).

> Section: The team and the close.

## Slide 7: team

### On the slide

- THE TEAM
- The team behind the product.
- [Image: Portrait of Matias]
- Matias
- Product lead · ex-Supercell, Forbes 30 Under 30
- [Image: Portrait of Lauri]
- Lauri
- Tech lead · AI engineering lead at Valuatum · AI engineer at Athlos
- [Image: Portrait of Miska]
- Miska
- Business lead · Finnish Defence Forces RDI, ex-NATO

### Speaker notes

About 30 seconds. Closing still open.
Options so far: “Satellites see too little. Walkers come too late. We fly in between.” / “The most trusted sensor on Europe’s grid is still a pair of boots. We just gave them wings.” / “Between space and the ground: on demand, within days, to the metre.”
Avoid saying “the only team”. Detection accuracy is not measured yet.
