# VCV pitch deck: content and speaker notes

Exported 28 Nov 2026 from the team's Slides deck (https://claude.ai/artifact/Bu8G2vcSHPxH9EsB2smsS6). Status: *Draft*. The live deck is the source; this is a snapshot. Max 3 minutes, no live video. Images are left out (cover photo licence unchecked; team portraits).

> Section: Who we are and what we use: EU space data for the grid.

## Slide 1: cover

### On the slide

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
- Slow and manual method with small coverage
- Helicopters
- Costly and weather-bound.
- Satellites
- Product-input ratio is too costly – >€100/km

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
- Space-enabled onsite awareness.
- EU satellite data tells us where to look. A drone goes there. The operator gets findings, not footage.
- On demand
- Fly where the risk is, when it matters, not on a fixed walking cycle
- Within days
- A change is seen in days, not after years
- To the metre
- Galileo positions every finding, so a crew walks straight to it

### Speaker notes

About 20 seconds.
“So we built the in-between: space-enabled onsite awareness. Europe’s own satellite data tells us where to look, a drone goes there, and the operator gets findings, not footage. On demand, within days, to the metre.”
Then move to how it works.

## Slide 4: solution

### On the slide

- THE PROCESS
- We don’t send pictures. We send findings.
- 01
- Plan
- Copernicus Sentinel
- identify points of interest with sufficient accuracy
- 02
- Fly
- Galileo HAS
- The drone flies the stretch, positioned to decimetres, no base station
- 03
- Report
- AI change detection
- Detects, recognises and processes data on-board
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
“So we built the in-between. Plan: Copernicus Sentinel shows where the ground near a line has changed, so we know where to look. Fly: a drone flies that stretch, positioned by Galileo to within decimetres, even in a forest with no mobile coverage. Report: our AI change detection compares it with the last flight and flags only what’s new: a structure, a dig site, stored goods under the wires. The operator gets a map of findings, each with a close-up, and decides where to send a crew. We don’t send pictures. We send findings.”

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
- Findings for €30 a km a year.
- €3.3bn a year
- Europe’s market for line inspection and maintenance, plus pipelines
- €0.40 a km
- what it costs us to fly
- Half of Fingrid
- covers our running costs of about €0.2–0.26M a year, team of 3–4 included
- Recurring revenue, € million
- 0.04
- 0.19
- 1.2
- 1.9
- 3.5
- 2027
- 2028
- 2029 break-even
- 2030
- 2031
- Draft model · profitable from 2029, losses peak at about €0.23M

### Speaker notes

About 35 seconds.
“Fingrid pays 30 euros per kilometre of line per year. It costs us 40 cents a kilometre to fly. Our running costs, team included, are about a quarter of a million a year, so half of Fingrid’s grid already covers them. And Fingrid is only the first case: inspection and maintenance of lines and pipelines in Europe is a 3.3-billion-euro market every year. We break even in 2029.”

Price €30/km/yr agreed with the Fingrid mentor. €0.40/km = 10 drones + software, about €20k a year, excluding staff. Staff estimate €60k a person. Growth chart from the updated model (28 Nov): revenue 40/194/1,230/1,915/3,505 k€; EBITDA −160/−66/+810/+1,215/+2,395 k€; team 3/4/6/10/15 at €60k. We cover the hardware at the start; don’t dwell on it.
Note: “Half of Fingrid”: 14,600 km × €30 = €0.44M; €0.2–0.26M ≈ 7,000–9,000 km.

> Section: The team and the close.

## Slide 7: team

### On the slide

- THE TEAM
- The team behind the product.
- [Photo]
- Matias
- Product lead · ex-supercell, forbes 30-under-30
- Lauri
- Tech lead · AI product engineering manager at Valuatum, AI engineer at Athlos
- Miska
- Business lead · FDF's defence RDI, ex-NATO

### Speaker notes

About 30 seconds. Closing still open.
Options so far: “Satellites see too little. Walkers come too late. We fly in between.” / “The most trusted sensor on Europe’s grid is still a pair of boots. We just gave them wings.” / “Between space and the ground: on demand, within days, to the metre.”
Avoid saying “the only team”. Detection accuracy is not measured yet.
