# VCV business case: drone grid inspection

Nov 28, 2026 · @Miska

Galileo HAS and camera navigation on Copernicus maps let a drone inspect power lines in forests and remote areas, instead of someone walking 10 km. We sell grid operators the software that plans, flies and reports those missions on drones they already own. Free Sentinel data picks where to look, and machine learning turns the footage into located findings.

**Pitch line (plan of 28 Nov, draft):** Galileo HAS plus ALAN on Copernicus maps let a drone inspect grid lines in forests and remote areas, instead of someone walking 10 km. Plan, Fly, Report.

**Two use cases:** **Patrol** flies a long stretch higher up and finds what changed since the last pass. **Inspect** loiters slowly at 50 m around a known problem for a close look.

**Three numbers to remember:**

- **206,000 km** of overhead line in Finnish forest (Fingrid 14,500 km plus \~192,000 km of distribution), walked every 1 to 3 years at best.
- **€30 per km a year, all in: about €0.44M a year for Fingrid.** That sits in the €20–30 range Fingrid's mentor named, against the \~€100 satellite service they rejected.
- **\~500,000 km** of transmission line in Europe, all covered by the same free satellites.

Figures marked "assumption" are our estimates and need confirming with Fingrid at 14:00.

## Fit with Fingrid's challenge brief

Fingrid's official brief (27 Nov 2026), "Change detection on transmission line corridors", sets the bar the jury will judge against. In their words, the task is to *"develop an accurate, scalable and affordable approach to detecting changes along transmission line corridors, particularly human-induced changes affecting grid safety and resilience."* The goal is *"timely, actionable information at a cost that enables large-scale operational use."* The brief gives no scoring sheet; it weighs accuracy, scalability and flexibility against cost.

| What the brief asks | How VCV meets it | Status |
| --- | --- | --- |
| Change detection across the entire grid, normally once or twice a year | Full drone Patrol sweep 1–2 times a year (see the full-network scenario) | Matches |
| More often, or on request, in selected areas during periods of increased risk | Sentinel ranks risk areas; Inspect missions on demand | Matches |
| Reliably detect changes larger than 2 × 2 × 1 m (L × W × H); 0.5 × 0.5 × 0.5 m in the optimal case | Drone imagery at a few cm per pixel, plus 3D from overlapping photos. Free Sentinel (10 m pixels) cannot see a 2 m object, which is why the drone does the detecting | Plausible, to prove in the pilot |
| Dimensional accuracy within 1 m in length, width and height | Height needs 3D: photogrammetry from the drone's overlapping images, positioned with Galileo HAS (decimetre level) without ground markers | Design; demo shows a size estimate if time allows |
| Detect at least 95% of changes | Industry tools report 95%+ on component recognition; we measure ours in the pilot. Flying the whole corridor, not samples, keeps misses down | Target, not yet proven |
| Only changes, not every structure in the right of way | The first sweep records a baseline of what is already there; later sweeps report only what is new, moved or gone. Galileo HAS makes passes line up | Core design; needs a baseline |
| Seasonal changes, within and between seasons | Compare like with like (same season where possible) and detect by shape and height, not colour | Design |
| Detection in cloudy weather | Drones fly under the clouds; Sentinel-1 radar sees through them for ranking | Matches |
| Commercial solutions exist but cost too much at scale | About €0.8M a year all in for the whole network, against €1.45M for the satellite pilot | Matches |
| Complement existing methods | Adds to walking; does not replace it | Matches |

**Objects of interest, in Fingrid's words:** buildings and structures, crossing lines and roads, excavation, stored goods. Use these four in the demo and the pitch. The brief says changes come from everyday activity and limited awareness of what needs permission, and "in extreme cases" from deliberate attempts to disrupt transmission.

**Corridor and network figures to cite:** the right of way is 26–42 m wide depending on the line, with a 10 m border zone on each side, so the area to watch is about 46–62 m wide. Fingrid has 14,600 km of lines, 320 km of submarine cable and over 46,000 towers at 110–400 kV (another slide rounds to 15,000 km). Our cost model uses 14,500 km; the difference is under 1%.

**Wider context:** this is the local sub-challenge "Resilient Finland – Space-enabled Critical Infrastructure and Command in a Hybrid Crisis", set with the Ministry of the Interior, Fingrid, the National Emergency Supply Agency (NESA) and Erillisverkot under the CASSINI "Cybersecurity for space-based strategic enablers" challenge. It names trusted positioning and situational awareness during disruptions, which Galileo OSNMA (authenticated signals) supports, as one line in the pitch. Fingrid runs an ISO/IEC 27001-certified security system with supplier security requirements, so we must pass supplier review; that sits in the security line of our cost to serve.

**What the brief changed in this doc:** reporting only changes against a baseline is now a core requirement, the detection list uses Fingrid's four object types, size, accuracy and 95% targets are in the tech requirements, and the pitch uses 14,600 km.

**Watch-out:** the brief leans on satellite imagery and AI. Our answer: satellites alone cannot see a 2 × 2 × 1 m change at an affordable price, as Fingrid's own pilot showed, so the satellite picks where and when and the drone gives the accuracy. Say this in the first 30 seconds.

## Customer and problem

Fingrid walks 14,600 km of line on a 1 to 3 year cycle, so a new threat next to a line can sit unseen for months. Their own words: the worry is people, on purpose or by accident, and satellites alone are too expensive and too slow.

**Who buys and who uses (hypothesis, to test at the 14:00 mentor interviews):**

- **Buyer:** Head of grid maintenance / asset management, with the head of security as co-sponsor. Budget line: maintenance services, already bought by competitive tender from contractors.
- **Daily user:** regional maintenance planners (Oulu, Jyväskylä/Varkaus, Hämeenlinna) who send patrol crews, and the asset experts who review findings and order a contractor to check (Fingrid has no field staff of its own). They don't need 24/7 monitoring, but they need enough clarity on the changes around their lines.
- **Champion:** Fingrid's R&D team, who ran an ESA satellite-monitoring pilot in 2025 and know exactly what it missed.

**What it costs today:**

| Fact | Number | Source |
| --- | --- | --- |
| Lines to inspect | 14,500 km (5,400 at 400 kV) | Fingrid, in tech-handover.md |
| Inspection method | Walking the terrain every 1 to 3 years; helicopter after storms and for hoar-frost | [Fingrid maintenance](https://www.fingrid.fi/en/grid/maintenance/transmission-lines/) |
| Foot patrol cost | **Assumption:** about €133 per km walked, estimated bottom-up (2–3 person crew at \~€55/h, \~9 km a day after travel), so about €0.8M a year on a 2.5-year cycle. See "Cost of walking" in the full-network scenario | To confirm with Fingrid |
| Outage cost to customers, 2024 | €4.7M (€2.2M in 2023); one tower falling on the 110 kV Kolsi–Forssa line caused 209 of the 374 MWh lost | [Fingrid reliability 2024](https://www.fingrid.fi/en/news/news/2025/main-grid-transmission-reliability-rate-remained-good-in-2024/) |
| Scale of the business | Turnover €1.27bn, capex €521M in 2024, a €4bn investment programme | [Fingrid 2024 results](https://www.fingrid.fi/en/news/news/2025/fingrid-oyjs-financial-statements-bulletin-januarydecember-2024-the-need-for-electricity-transmission-and-grid-connection-continued-to-grow-rapidly--fingrids-grid-investments-increased-to-a-reco/) |
| Satellite-only monitoring | ESA-funded pilot with 9 other TSOs on \~200 km: algorithms worked, but accuracy for the data cost did not justify deployment (Dec 2025) | [Fingrid R&D summary](https://www.fingrid.fi/globalassets/dokumentit/fi/yhtio/tki-toiminta/transmission-line-monitoring-using-space-based-technologies---summary.pdf) |

**The real pain is not the walking bill, it is the blind time.** Saving patrol hours is worth well under €1M a year to Fingrid. One prevented tower-level incident, or one sabotage found days earlier, is worth more than that. So we pitch **time to detection** first and cost second.

**Why now:**

1. **Hybrid threats.** Estlink 2 was damaged on 25 Dec 2024. Fingrid names deliberate human damage as its biggest worry.
2. **Law.** Under the EU [Critical Entities Resilience Directive](https://www.dlapiper.com/en/insights/publications/2026/07/cer-directive-enters-a-new-phase-as-critical-entity), member states had to designate critical entities by 17 July 2026. Designated operators have 10 months to put risk assessments and resilience measures in place, so budgets are being set now for mid-2027.
3. **Precise EU positioning is live.** Galileo HAS has run since January 2023 and OSNMA since July 2025, both free. Decimetre, authenticated positions make BVLOS flights and repeat comparisons trustworthy.
4. **Inspection ML works.** Vendors report over 95% accuracy recognising 40+ line components ([Sharper Shape, 2024](https://dronelife.com/2024/10/09/sharper-shape-introduces-ai-powered-asset-insights-for-utility-inspections/)); Hepta finds 11 more defects per km than manual methods ([Elektrilevi case](https://heptainsights.com/case-study/elektrilevi)).
5. **BVLOS is now real.** Elia flew 85 km of line BVLOS in one week ([Avy, Dec 2025](https://avy.eu/use-cases/remote-monitoring/elia)); Statnett runs remote docked drones ([FlytBase, 2025](https://www.flytbase.com/blog/statnett-deploys-first-remote-drone-inspection-with-flytbase)).

### Finland's grid: the evidence

Finland has about 206,000 km of overhead power line running through forest, and the last big storm put trees on it by the tens of thousands. The law now treats this as critical infrastructure.

| Fact | Number | Source |
| --- | --- | --- |
| Distribution grid | 426,000 km, 55% underground, so \~192,000 km overhead; 77 network companies | [Elenia, Jan 2026](https://www.elenia.fi/en/news/storm-hannes-demonstrated-a-serious-risk-finlands-electricity-network-is-too-vulnerable/); [Energiateollisuus 2024](https://energia.fi/wp-content/uploads/2020/09/tarkea-tietaa-sahkonjakelusta-2024.pdf) |
| Transmission grid | Fingrid 14,500 km; the main grid is set to roughly double in ten years, with 80 substation projects underway | [Fingrid magazine 2/2025](https://www.fingrid.fi/globalassets/dokumentit/en/publications/corporate-magazine/fingrid-magazine-2_2025.pdf) |
| Storm Hannes, Dec 2025 | \~190,000 customers without power in Western Finland; at Elenia alone 76,000 customers, \~20,000 trees on lines, 2,800+ repairs, some outages over a week, €12–13M cost, over half of it compensation | [Elenia, Jan 2026](https://www.elenia.fi/en/news/storm-hannes-demonstrated-a-serious-risk-finlands-electricity-network-is-too-vulnerable/) |
| Penalty for slow repairs | Compensation from 10% (12–24 h) up to 200% of the customer's annual network fee, max €2,000 per customer a year | [KKV](https://www.kkv.fi/en/consumer-affairs/housing/electricity/compensation-for-power-cuts/) |
| Security-of-supply law | Electricity Market Act (2013): storm or snow outages may last at most 6 h in towns, 36 h elsewhere. Deadline 2028 per [EEA](https://climate-adapt.eea.europa.eu/en/metadata/case-studies/replacing-overhead-lines-with-underground-cables-in-finland); later sources say 2036 | EEA; Elenia |
| Cost of weatherproofing | Elenia alone has invested €1.6bn since 2011; the national estimate is €2.8bn for distribution security of supply | [Elenia](https://www.elenia.fi/en/news/storm-hannes-demonstrated-a-serious-risk-finlands-electricity-network-is-too-vulnerable/); [EEA](https://climate-adapt.eea.europa.eu/en/metadata/case-studies/replacing-overhead-lines-with-underground-cables-in-finland) |
| Critical infrastructure law | Finland's CER act in force 1 Jul 2025, 11 sectors including energy; critical entities named by 17 Jul 2026, then must assess risks, keep a resilience plan and report incidents | [Finnish Government, Jun 2025](https://valtioneuvosto.fi/en/-/1410869/new-legislation-to-strengthen-protection-of-critical-infrastructure-and-resilience-of-society) |
| Drones already in use | Elenia flies its network with partner Airpelago, mostly automatic, photos plus laser (summer 2026). Kymenlaakson Sähköverkko and Järvi-Suomen Energia used Hepta drones after storms, "2–3x faster than on foot" | [Elenia, Jul 2026](https://www.sttinfo.fi/tiedote/72196623/sahkoverkon-tarkastuslennot-drooneilla-jatkuvat-elokuun-loppuun-asti?lang=fi); [Hepta, 2021](https://heptainsights.com/airborne-storm-inspections-over-finnish-islands/) |

**What this means for the pitch:**

- **The problem is trees and people near overhead lines in forest,** and Finland has 206,000 km of it. Undergrounding fixes part of the distribution grid at billions of euros, but never the 400 kV backbone.
- **Slow finding costs money by law:** every hour past 12 h moves a customer up the compensation scale.
- **Grid companies already buy drone flights.** That confirms the software-first model: they need to know where to send the drones they already have, and what the footage shows.

### What Fingrid told us (mentor interview, 28 Nov)

Fingrid's real need is to know what happens on its lines between inspections, and the price ceiling for that is far below €1.5M a year. Their words, translated and summarised from Miska's notes:

| Topic | What Fingrid said | What it changes for us |
| --- | --- | --- |
| Today's method | Walking, on a risk-based schedule. The cycle can be up to 3 years; about every 2 years would be enough, but walking more often is not cost-effective. Helicopter inspection was dropped in 2005. No satellite service is in use. Fingrid has no field staff: contractors do all the work | Our buyer orders work from contractors. We tell them where to send one |
| The real need | They are obliged to know at all times what is on their lines. A structure built under a line, or someone climbing on it, can appear the day after an inspection. 110 kV lines have about 5.9 m minimum ground clearance | Lead the pitch with "between inspections" |
| Not a replacement | "This doesn't replace anything we have now; it's an extra cost. The question is how much more we pay to know a bit more and carry a bit less risk" | Sell knowledge and lower risk. Don't claim walking savings |
| Price | The satellite pilot was roughly €100 per km a year (€1.5M for 15,000 km): "far too much". Asked what would work: "somewhere around 20–30"; the team proposed €30 and the mentor agreed it should be around there | **€30 per km a year, all in** (about €0.44M for Fingrid) |
| What they want to see | "We're interested in the finding, not the image." A map that marks problem spots, coloured by risk, with a close-up of each spot to verify it. No 15 km of footage | Report = findings on a map with a verification photo |
| How they'd use it | They don't need 24/7 monitoring or a phone call at night, but they do need enough clarity on the changes happening around their lines. A tool for an expert to review critical spots and decide whether to send a contractor. Missions on a fairly sparse schedule, more often in risk areas, plus on-demand missions | Scheduled plus on-demand Patrols; expert review workflow |
| What to detect | Built structures and construction around the lines. Vegetation causes few faults for Fingrid, and they clear corridors thoroughly in one go. Most activity happens in the snow-free season. Hostile actors are a possible future angle | Detection focus for the demo and pilot: structures, machines, earthworks near lines |
| Satellite resolution | The pilot used about 30–50 cm paid imagery. Open data is too coarse for change detection on its own | Sentinel ranks risk areas and plans routes; the drone does the seeing |
| Drones | Drone-in-a-box pilot planned next year, already tried at substations. Commercial drones now do 100–200 km. "Drone-in-a-box is trivial"; the value is the operating concept and how the data is processed | Confirms software-first: we sell the concept and the detection, not hardware |
| Crisis | Helicopters depend on weather and availability; in a big outage cost stops mattering if you know where the fault is. National blackout last in 1973 | A later add-on, not the core case |
| What the jury wants | Nobody builds buyable software in two days. Show the concept and some proof it could work in practice | Demo = real footage, real findings on the map, honest labels |
| Not a data reseller | Nobody pays for raw images or global map data run through a model. The value is real information about their own lines. An 80% answer at €20 beats a 100% answer at €100 | Sell findings and the workflow around them, never imagery. Price stays in the €20–30 band |
| False changes | Satellite change detection flags seasonal changes, such as grass turning brown, as threats. A public 2022 electricity research programme report covers this | Satellite only ranks areas. The drone ML detects shapes (structures, machines), not colour change |
| Regulation | No plans to ban drones over lines; a ban could not be enforced over hundreds of thousands of km. Fingrid and its contractors may fly | Not a blocker. Keep it as a one-line answer for Q&A |
| Europe | Detection is broadly the same everywhere. Central Europe adds landslides and ground movement; Australia has long remote lines | One product scales across Europe; ground movement is a later add-on |
| Cadence | Optimal is 1–2 inspections of the whole network a year, more often in risk areas, plus on-demand missions | This is the default schedule inside the €30 price |
| Proactive | Catching a change before it causes damage is the proactive part. Tower collapses are already seen by grid systems. Predicting construction before it starts is not a satellite question | Pick the battle: detect new structures and activity near lines early, don't promise prediction |
| Demo data | No before/after (time X, time Y) data exists. Shapefiles of the best line stretches are shared in a message thread | Demo shows these stretches as monitored areas on the map |
| Prioritisation | Risk scoring helps prioritise. A structure that has stood there a long time can usually wait a day, and Fingrid doesn't need 24/7 monitoring, only enough clarity on what changed | Findings are ranked by risk on the map. We promise no alarms |
| Differentiation | A satellite service needs no local presence, so a rival from Australia can sell here as easily. Same product and concept means a price war, and the customer picks the cheapest. This is not a new problem, and solutions exist | Compete on located drone findings, the data loop, the operating concept and EU sovereignty, not on price |
| Scope | Once the core technology works, what it detects is secondary. Pitch what it does, not everything it could detect | One job on stage: new structures and activity near lines |
| Verdict | Validated much of the concept and called the Fingrid case a good one | Fingrid is the example case. Other corridors follow later |

**Our team's ML angle:** a team member has trained image-recognition models for dental imaging, which is the same kind of detection problem on a smaller scale.

**How we keep false alarms down:** satellite change detection mistakes seasons for threats, for example grass turning brown in late summer (Fingrid pointed to a public 2022 electricity research programme report on this). So we split the job:

- Sentinel only ranks where to fly; it never raises a finding on its own.
- The drone ML detects shapes, such as a new building, a crane or a parked machine under a line, rather than colour changes.
- Repeat flights line up thanks to Galileo HAS, so a finding is compared with the same spot last time.
- An expert confirms every finding with its close-up before a contractor is sent; confirmed and rejected findings both train the model.

## Value proposition and why EU space data

We sell Fingrid a sharper answer to one question: which kilometres need attention this week, and what exactly is wrong there. The product runs in three steps, and each one rests on an EU space component.

| Step | What the customer gets | EU space component | Why it matters |
| --- | --- | --- | --- |
| Plan | A ranked "fly first" list of risk areas (felling, new tracks or clearings, vegetation growing faster after good summers) and ready-made drone routes. Sentinel ranks; it does not need to see the object itself | Copernicus Sentinel-1 radar (dark, cloud) and Sentinel-2 optical | Free, covers all 14,500 km every few days. Paid high-res imagery is what Fingrid called "too expensive" |
| Fly | An autonomous Patrol or Inspect mission on the customer's own drone, positioned precisely along a forest corridor | Galileo HAS (decimetre) and OSNMA (authenticated); ALAN matches the camera view to Copernicus maps as a second, independent position | Repeat passes line up image to image, so changes stand out. Two position sources make BVLOS flights over remote forest trustworthy |
| Report | Findings on a map, coloured by risk, each with a close-up photo to verify it: "new structure 14 m from tower 212". An expert reviews and decides whether to send a contractor. Not 24/7 monitoring, but enough clarity on what changed | Galileo position on every finding | Crews go straight to the spot. People get findings, not hours of footage |

**Two use cases, one product:**

|  | Patrol | Inspect |
| --- | --- | --- |
| Job | Sweep a long stretch, find what changed since the last pass | Look closely at one known problem |
| Flight | Long, higher, steady speed | Slow orbit at about 50 m |
| Triggered by | The Plan step's ranking, or a schedule | A Patrol finding, a Sentinel flag, or a fault report |
| Output | Changes between passes, ranked | Close-up photos for a repair decision |

**Three promises, in the customer's words (to confirm with Fingrid):**

1. **Know what changed between walks.** New structures, machines and earthworks near a line show up in weeks, not at the next walk two or three years later.
2. **Findings, not footage.** A map of problem spots coloured by risk, each with a close-up to verify. Fingrid: "we're interested in the finding, not the image."
3. **A look on demand.** When something worries the expert, they start a mission and get an answer the same day.

What we do **not** promise: fewer walks. Fingrid sees this as an added cost for more knowledge and a bit less risk, and that is how we price it.

### What the tech team should build

Requirements from Fingrid's challenge brief and the mentor, in priority order. The jury wants the concept and proof it could work, so the demo needs items 1 to 4; the rest can be shown as design or stated as targets.

| # | Requirement | Source | Demo by 19:00 |
| --- | --- | --- | --- |
| 1 | **Detect Fingrid's four object types in the corridor** (right of way plus border zones, about 46–62 m): buildings and structures, crossing lines and roads, excavation, stored goods. Detect by shape and height, not colour | Brief: objects of interest. Mentor: seasonal colour change gives false alarms | Must: one real detection on today's footage |
| 2 | **Report only changes:** compare with a baseline of what was there before; known structures are not findings | Brief: "only changes shall be detected, not all structures and activities" in the right of way | Must: show baseline vs new object, even if the baseline is labelled sample |
| 3 | **A finding, not an image:** type, Galileo position, size (L × W × H), distance to the nearest tower or line, date and a close-up | Mentor: "the finding, not the image". Brief: 1 m dimensional accuracy | Must; size can be a labelled estimate |
| 4 | **A map of the line coloured by risk**, findings as pins, a ranked list for the expert | Brief: timely, actionable information. Mentor: clarity on changes, no 24/7 alarm | Must: show the shapefile stretches as monitored areas |
| 5 | **Accuracy targets:** changes over 2 × 2 × 1 m reliably (0.5 m cube in the best case), size error 1 m or less, at least 95% of changes found | Brief: change detection objectives | State as targets; the pilot measures them |
| 6 | **Expert review:** confirm or reject, hand to a contractor; every decision is saved as a training label | Mentor: contractors do all field work | Should: confirm/reject buttons |
| 7 | **Plan missions:** whole grid 1–2 times a year; Sentinel-1/-2 ranks risk areas for extra or on-request flights, cloud or not | Brief: intervals, on request, cloudy weather | Simulated, labelled |
| 8 | **Repeat passes line up** (Galileo HAS) so baselines match and size is measured in 3D | Brief: dimensional accuracy, only changes | Design only |
| 9 | **Runs on the customer's drones**; no hardware of our own | Mentor: hardware is trivial | Say it, no build |
| 10 | **Cheap and secure to run:** free Sentinel, no paid high-resolution imagery; meets Fingrid supplier security (ISO/IEC 27001) | Brief: affordable at scale; Fingrid information security | Say it, no build |

Out of scope for the pitch: vegetation, cataloguing every existing structure, jamming, fixed-wing drones, 24/7 alerts.

Out of scope for the pitch: vegetation, a long list of detectable objects, GNSS jamming, fixed-wing drones, 24/7 alerts.

## Business model and pricing

We sell software, priced per kilometre of line per year, and we stay software-first: our platform picks the stretches, plans and positions the missions on Galileo, and turns the imagery into findings. It runs on drones the customer already owns, or that a contractor flies. Fingrid and many other grid operators already have their own drones, so we sell the brain, not the airframe. Later we add fixed-wing drones, which cover far longer stretches per flight at higher speed.

**Update 28 Nov (team decision):** at the start we supply and fly the drones ourselves, at about €1,000 per drone per year, so the customer's €30/km is all in, flights included. The pitch stays on the software; hardware is a means to start, not the product.

**Three revenue lines:**

| Line | Who pays | Price (mentor-checked range, still to agree) | What's included |
| --- | --- | --- | --- |
| Line watch, transmission | TSOs | **€30 per line-km per year, all in** | Sentinel risk ranking of every km, route plans for Patrols (a full sweep 1–2 times a year, more often in risk areas), ML findings on a risk-coloured map with a verification close-up, on-demand missions up to a yearly cap. Fingrid's mentor put the acceptable level at around €20–30 |
| Extra on-demand missions | TSOs | €10 per km flown beyond the cap | For busy seasons or a specific worry |
| Line watch, distribution | DSOs | €5 per km per year plus €10 per km flown | Vegetation and storm focus; many km, lower value per km (not yet checked with a DSO) |
| Detection-only licence | Utilities and drone operators with their own imagery | €5–10 per km of line analysed | Our ML and Galileo-tagged findings on footage they already collect |
| Crisis mode (later) | TSOs, DSOs, authorities | Per event | After a storm or outage, rank where to fly first and fly when helicopters can't |

**What Fingrid would pay at full rollout:** 14,500 km × €30 = **about €0.44M a year**. Fingrid sees it as an added cost, not a replacement, so the case is value for risk: it is under 10% of its €4.7M outage cost in 2024, and less than a third of the €1.5M satellite service it rejected.

**Unit economics (rough, to sharpen tonight):**

- Sentinel data and Galileo HAS are free, so our biggest inputs cost nothing. Cost to serve is about €14.50 per km a year with Fingrid alone and about €3 at scale (see Cost analysis).
- The customer flies its own drones (Fingrid pilots drone-in-a-box next year), so we carry no airframe, pilot or flight cost.
- Gross margin at €30/km: about 90–95% before staff costs (team calculation, 28 Nov: €20k a year per 10-drone fleet). After staff at about €60k per person, EBITDA margin is about 65% from 2029 (see the financial model).

**How a deal starts:** a paid pilot on one 50–100 km stretch of Fingrid line (e.g. Kymi–Yllikkälä 400 kV, already in the demo), about €30–50k for 6 months, co-funded by an ESA or EUSPA programme. Success = findings that a foot patrol confirmed, and patrol-days saved.

## Market sizing

The market is billions, not €80M. Europe spends more than €2.2bn a year inspecting and maintaining power lines, and the world spends $29bn on utility vegetation management alone. Our earlier €80M was only our own price times Europe's km, which is our revenue ceiling at today's prices, not the market.

**TAM: what grid and corridor owners already spend (sourced market reports)**

| Market | Size | Growth | Source |
| --- | --- | --- | --- |
| Power line inspection and maintenance, Europe | More than €2.2bn a year | n/a | [AERIAL-CORE, IEEE T-FR 2025](https://rpg.ifi.uzh.ch/docs/aerialcore_tfr25.pdf) |
| Overhead line inspection, global | $2.84bn (2024) to $6.0bn (2035) | 7.0% a year | [BIS Research, Nov 2025](https://bisresearch.com/insights/overhead-line-inspection-market-to-reach-dollar60019-million-by-2035) |
| Overhead line inspection, Europe | $393M (2024) to $779M (2035) | 6.4% a year | [BIS Research, Dec 2025](https://bisresearch.com/insights/europe-overhead-line-inspection-market-to-reach-779-million-dollar-by-2035) |
| Utility vegetation management, global (Europe second after North America) | $29.1bn (2025) to $47.0bn (2034) | 5.5% a year | [MRFR via T&D World, Jul 2025](https://tdworld.com/vegetation-management/news/55303849/utility-vegetation-management-market-to-reach-us4697-billion-by-2034-rising-at-548-cagr) |
| Pipeline right-of-way surveillance, global (Europe 28.4%) | $4.2bn (2025) to $7.9bn (2034) | \~7.5% a year | [Market Intelo, Jun 2026](https://marketintelo.com/report/pipeline-right-of-way-surveillance-market) (low confidence) |
| Utility drones, global (Europe \~30%) | $0.21bn (2025) to $2.2bn (2035) | 26% a year | [MRFR, Sep 2026](https://www.marketresearchfuture.com/reports/utility-drones-market-8348) |

**TAM (Europe, power lines plus pipelines): about €3.3bn a year.** That is €2.2bn for lines plus about €1.1bn for pipeline corridors (28.4% of $4.2bn). Vegetation management is far larger, but it is mostly tree-cutting labour, which we steer, not replace.

**SAM: the inspection budget our software can address in Europe: about €360M a year (2024), growing to about €550M by 2031.** This is the European overhead line inspection market (BIS), converted at $1 = €0.92 (assumption). It is the spend on deciding where to look and looking, which is exactly what our Plan and Report steps change.

**SOM: what we can realistically win in 3 to 5 years (bottom-up, assumptions marked):**

| Year | Customers | Km | Revenue per year |
| --- | --- | --- | --- |
| 2027 (year 1) | Fingrid paid pilot, co-funded | 50–100 | \~€0.05M |
| 2029 (year 3) | Fingrid in full; Elering and AST; 3 Finnish distribution companies | 25,200 transmission; \~60,000 distribution | \~€1.2M |
| 2031 (year 5) | Plus Svenska kraftnät and Statnett; \~10 Nordic distribution companies; detection licences | \~52,200 transmission; \~200,000 distribution | \~€3.5M |

At €30 per km for transmission and about €7 for distribution (assumptions), year 5 is about **0.6% of the European SAM**. Fingrid is the reference customer and the transmission business; distribution companies are the volume, because vegetation and storms are their bigger problem and Finland has 13 times more of their overhead line.

**Scaling to Europe:** Fingrid's mentor says detection is broadly the same everywhere, so one product serves any European grid. Central Europe adds landslides and ground movement as a later use case, and Australia's long remote lines are a market beyond Europe.

**Tailwinds:** the EU says grids need €584bn of investment this decade, and 40% of distribution grids are over 40 years old ([EU Grid Action Plan](https://energy.ec.europa.eu/publications/eu-action-plan-grids_en)). Fingrid's main grid is set to roughly double in ten years. More and older line means more to inspect.

**How to say it on stage:** "Europe spends over €2 billion a year inspecting power lines, mostly by walking and flying the whole network. We make that spend go only where something changed." Keep the report figures for Q&A.

## Cost analysis: VCV vs today's methods

*Partly superseded on 28 Nov: our cost to serve is now the team's calculation in the Financial model (€20k a year per 10-drone fleet before staff, staff pending). The method comparisons below still hold.*

For a transmission operator, VCV adds about €34–44 per km a year on top of today's walking, including the customer's own drone flights. Fingrid told us it would not replace anything, so the comparison that matters is price against the risk it removes and against the alternatives for knowing what happens between walks.

**Our own cost to serve (cost of goods), per km of line per year, all assumptions:**

| Cost item | Basis | Early (Fingrid only, 14,500 km) | At scale (\~250,000 km) |
| --- | --- | --- | --- |
| Satellite data | Sentinel-1 and -2 are free ([Copernicus Data Space](https://dataspace.copernicus.eu/about)); commercial-scale processing runs on paid cloud | €0 | €0 |
| Satellite processing and storage | \~0.2 km² of corridor per km, a new scene every few days | \~€0.50 | \~€0.30 |
| Galileo HAS and OSNMA | Free of charge ([EUSPA](https://www.euspa.europa.eu/eu-space-programme/galileo/faqs/galileo-free)); E6 receiver or internet corrections on the customer's drone | €0 | €0 |
| ML on drone imagery | 10–20% of km flown, \~50–100 images per km, \~€0.01 per image on cloud GPUs | \~€0.15 | \~€0.15 |
| Hosting and software operations | \~€50k a year, mostly fixed | \~€3.40 | \~€0.40 |
| Model training and labelling | \~€100k a year, mostly fixed | \~€6.90 | \~€0.60 |
| Customer support and success | \~0.5 person per TSO early; shared at scale | \~€3.50 | \~€1.50 |
| **Total cost to serve** |  | **\~€14.50/km** | **\~€3/km** |

Against €30/km, gross margin is about 50% with Fingrid alone and about 90% at scale. Against \~€7/km for distribution, it only works at scale (\~60%). The free EU space data is why the price works at all: imagery and positioning cost us nothing, while the satellite pilot Fingrid rejected paid for 30–50 cm imagery of every km.

**What the customer pays in total, per km of line per year (transmission):**

| Method | What it delivers | Unit cost (sourced) | Per km per year | Source |
| --- | --- | --- | --- | --- |
| Foot patrol (Fingrid today) | Close look at every km, every 1–3 years | \~€133 per km walked (bottom-up estimate, €62–305) | €21–153 (base €53) | [Fingrid](https://www.fingrid.fi/en/grid/maintenance/transmission-lines/) cycle; cost to confirm |
| Helicopter LiDAR or photo survey | Full condition and clearance model, every few years | €15–26 per km flown (EU operator, 2025); \~€150/km for conventional campaigns | €5–50 if every 3 years | [AISPECO via MundoGEO](https://mundogeo.com/2025/04/24/how-much-can-making-a-system-lighter-save/?lang=en); [AERIAL-CORE](https://rpg.ifi.uzh.ch/docs/aerialcore_tfr25.pdf) |
| Helicopter patrol (visual) | Fast look after storms | $120–200 per km; $1,200–2,500 per hour (vendor) | per event | [UAV Imaging](https://www.uavimaging.com/comparison/drone-vs-helicopter-inspection/) |
| Drone service, scheduled patrol | Images and defect AI for the whole network on a cycle | $40–80 per km patrol; detailed $300–2,000 per mile (vendor ranges) | €15–75 for a patrol every 1–2 years | [UAV Imaging](https://www.uavimaging.com/comparison/drone-vs-helicopter-inspection/); [SPH Engineering](https://www.sphengineering.com/news/drone-powerline-inspections) |
| In-house drone program | Own crew and drones | $25–50k to start, $10–20k a year per program, plus pilot time | Depends on use | [SPH Engineering](https://www.sphengineering.com/news/drone-powerline-inspections) |
| Satellite-only monitoring | Risk map; someone still has to go | Not published | n/a | Fingrid's pilot found it [not cost-justified](https://www.fingrid.fi/globalassets/dokumentit/fi/yhtio/tki-toiminta/transmission-line-monitoring-using-space-based-technologies---summary.pdf) |
| **VCV** | **Weekly watch of every km; Patrol or Inspect only where it changed; located findings** | **€30/km all in, plus own drone on 10–20% of km at \~€40–70 per flown km** | **\~€34–44, on top of walking** | Our model |

**Reading the table honestly:**

- **VCV adds to walking; it does not replace it.** Fingrid still walks for structural condition every 2–3 years. We cover what happens between walks, which is the part they said they care about.
- **Against the only other way to watch every km between walks:** the satellite service Fingrid piloted cost \~€100 per km a year. We are at €30 because free Sentinel only ranks where to look and the drone gets the detail where it matters.
- **Against walking more often:** an extra walk of every km at the assumed \~€100 per km costs more than three years of VCV, and still leaves the time between walks blind.
- **Value for risk:** Fingrid's 2024 outage cost was €4.7M, about €320 per km of line. VCV is under a tenth of that.

**Against direct competitors:**

| Competitor | Model | Price | What the customer gets | Where VCV differs |
| --- | --- | --- | --- | --- |
| [Hepta](https://heptainsights.com/case-study/elektrilevi) | Drone service plus defect AI | Not published; claims \~2x cheaper than alternatives | Elektrilevi: cycle cut from 7 to 2.5 years, 11 more defects per km | They fly everything on a cycle; we say which km to fly this week, on the customer's drones |
| Airpelago (flies [Elenia](https://www.sttinfo.fi/tiedote/72196623/sahkoverkon-tarkastuslennot-drooneilla-jatkuvat-elokuun-loppuun-asti?lang=fi)) | Automated drone imaging and laser service | Not published | Photo and 3D model of the network, flown twice | Survey on a schedule; no satellite trigger, no change alerts between flights |
| [sees.ai](https://www.nationalgrid.com/powering-future-national-grid-rolls-out-centralised-autonomous-drone-inspections-across-its-network) (National Grid) | Remote BVLOS drone operations from a control room | Not published | Close inspection of towers and conductors | Operations platform; does not decide where to look |
| [LiveEO](https://business.esa.int/news/german-liveeo-secures-significant-investment-0) | Satellite risk monitoring, €19M raised | Not published | Vegetation and third-party risk maps | Stops at a map; we confirm on the spot with a drone and a Galileo position |
| [Overstory](https://impactalpha.com/overstory-secures-43-million-to-predict-and-prevent-utility-sparked-fires/) | Satellite vegetation AI, $43M Series B | Not published | Vegetation and wildfire-fuel maps (PG&E) | Wildfire-led, US-focused; no drone loop |

None of the five publishes prices, so the comparison is on what is delivered. Our cost advantage is structural: free Sentinel and Galileo data instead of paid imagery or own aircraft.

## Scenario: the whole Fingrid network at least once a year

*Partly superseded on 28 Nov by the team's cost calculation (see Financial model): we now fly our own drones, so Fingrid's €30/km includes flying and the contractor costs below no longer apply. The coverage logic still holds: about 18,000 km of line a year, about 780 flight hours, snow-free season.*

What it takes, what it costs and who pays, if VCV covers all 14,500 km of Fingrid line at least once a year, with risk areas flown a second time and on-demand Inspect missions on top. Figures are 2027 estimates. Anything not linked is **our assumption** and is marked.

**Bottom line:** one full sweep a year is affordable. Fingrid would pay about €0.8M a year in total, which is €30/km to us plus about €25/km to its drone contractors. That is about half the €1.45M satellite service they rejected, and it comes with a checked finding for every change. Our share runs at a 52–68% gross margin, but **Fingrid alone funds only 2–3 people**. Break-even needs about €0.8M ARR, roughly Fingrid plus one Baltic TSO and a few distribution companies.

### 1. Flying: kilometres, hours, fleet and people

| Item | Value | Basis |
| --- | --- | --- |
| Full sweep | 14,500 line-km | Fingrid network, once a year |
| Risk areas flown a second time | 2,900 line-km (20% of network) | Assumption: near towns, roads, construction zones, flagged by Sentinel |
| On-demand Inspect missions | \~600 line-km (about 300 missions × 2 km) | Assumption |
| **Total inspected per year** | **\~18,000 line-km** |  |
| Drone flight-km per inspected km | \~3× (out, along, back) | [Elia BVLOS proof of concept](https://avy.eu/use-cases/remote-monitoring/elia): 261.6 km flown for 85 km of line |
| **Flight hours** | **\~780 h a year** | Elia pace: 3 h 42 min for 85 km of line |
| Data per line-km | \~0.6 GB (2 cameras, a 20 MP photo every 25 m each) | Assumption |
| Season | \~100 flying days, May to October | Snow-free season (Fingrid mentor); weather days removed (assumption) |
| Mobile crew output | \~60 line-km a day (van, 1 pilot, 2 docked or hand-launched drones) | Assumption. Elia's pace is \~23 km of line per flight hour; we allow for moving between launch sites |
| **Crews** | **3 contractor crews in season** (\~300 crew-days) | 18,000 ÷ 60 ÷ 100 |
| **Drones** | **7** (2 per crew + 1 on-demand spare) |  |
| **Contractor pilots** | **3–4** (seasonal) | Fingrid uses contractors for all field work |
| Docks (drone-in-a-box) | 20–30, only at hotspots | One dock covers \~20 km of line ([DJI Dock 2](https://enterprise.dji.com/fr/dock-2/specs): 10 km radius, 50 min, -25 to 45 °C). Covering the whole network would take **\~725 docks**, about €29M at an assumed €40k each installed. So docks suit hotspots that need weekly looks, while crews (later fixed-wing) cover the network |

### 2. Data, compute and storage (our side)

| Item | Per year | Cost | Basis |
| --- | --- | --- | --- |
| Raw imagery | \~11 TB (\~1.4M images) | Stays with contractor, 90 days | Assumption |
| Edge filtering (laptop GPU in the van) | Keeps \~5% of frames | Included in crew kit | Assumption |
| Uploaded to cloud | \~0.5 TB, plus all finding crops | €0.3k storage | Cloud list prices (assumption) |
| ML inference | \~20 GPU-hours | <€0.1k | \~20 images/s on one cloud GPU (assumption) |
| Sentinel ranking of 14,500 km | Every 5–6 days, free data | €2–5k compute | Copernicus data is free; compute is our assumption |
| **Total cloud** |  | **\~€5–10k a year** | Compute is not the cost. People are |

### 3. Our cost to serve Fingrid

| Cost line | € a year | Note |
| --- | --- | --- |
| Mission planning and customer support (0.5 FTE) | 40k | Assumption: €80k per fully loaded FTE in Finland |
| Finding QA before the expert sees it (0.5 FTE) | 40k | \~1,800 candidate findings a year (1 per 10 km, assumption) |
| ML retraining and model ops (0.5 FTE) | 40k |  |
| Cloud, maps, monitoring | 10k | Table 2 |
| Security, audit, insurance for critical-infrastructure data | 10–80k | Range: CER-grade requirements are not yet known |
| **Total** | **140–210k (€10–14.50/km)** | Matches the early cost-to-serve above |

### 4. What Fingrid pays in total, compared with the alternatives

The drone contractor cost is **assumed** at €1,200 per crew-day (van, pilot, kit) ÷ 60 km = **€20 per line-km inspected**, so about €360k a year for 18,000 km.

#### Cost of walking, estimated bottom-up

We don't need Fingrid's exact figure: a crew-day estimate is enough to compare.

**Formula:** cost per km walked = (crew size × hours per day × hourly rate + vehicle per day) ÷ km checked per day, where km checked per day = (hours per day − travel hours) × walking-and-checking pace.

| Input | Low | Base | High | Basis |
| --- | --- | --- | --- | --- |
| Crew size | 2 | 2.5 (2–3) | 3 | Miska |
| Hourly rate per person, billed (wage + \~25% employer costs + contractor overhead and margin) | €45 | €55 | €65 | Assumption |
| Working day | 8 h | 8 h | 8 h |  |
| Travel to and between access points | 1.5 h | 2 h | 2.5 h | Assumption; remote forest lines |
| Walking and checking pace (corridor \~50 m wide, \~3 towers per km) | 2.0 km/h | 1.5 km/h | 1.0 km/h | Assumption; 46,000 towers on 14,600 km is 3.2 per km (Fingrid brief) |
| Vehicle per crew-day | €80 | €100 | €120 | Assumption |
| **Km checked per day** | 13 | 9 | 5.5 |  |
| **Crew-day cost** | €800 | €1,200 | €1,680 |  |
| **Cost per km walked** | **€62** | **€133** | **€305** |  |
| Per network-km a year (walk every 3 / 2.5 / 2 years) | €21 | €53 | €153 |  |
| Fingrid network a year (14,600 km) | €0.30M | €0.78M | €2.2M |  |

**What it means:** a walking crew and a drone crew cost about the same per day (\~€1,200), but the drone crew checks about 60 km against 9. So a km costs about €133 on foot and about €20 by drone. Walking the whole network every year would cost about €1.9M, which is why Fingrid walks only every 2–3 years. VCV's yearly sweep plus risk areas costs about €0.8M all in, on top of walking. We still do not claim walking savings.

| Option, whole network | VCV fee | Flying | **Total a year** | **Per network-km a year** | What Fingrid gets |
| --- | --- | --- | --- | --- | --- |
| **VCV at €30 + contractor drones** | €435k | €360k | **€0.80M** | **€55** | Every km once, risk areas twice, a checked finding per change |
| **VCV at €20 + contractor drones** | €290k | €360k | **€0.65M** | **€45** | Same |
| VCV at €30 + fixed-wing (later, \~300 km a day) | €435k | \~€70k | **€0.51M** | **€35** | Same, faster |
| Satellite-only service (Fingrid pilot) |  |  | **€1.45M** | **€100** | Change maps at 30–50 cm, no drone check; rejected as too expensive |
| Bought drone patrol service (Hepta-type) |  | €37–74 per km flown (vendor range) | **€0.67–1.3M** | **€46–92** | Images on a cycle, no satellite targeting, no risk ranking |
| Helicopter patrol, once a year |  | €130–185 per km | **€1.9–2.7M** | **€130–185** | Visual patrol; Fingrid dropped helicopters in 2005 |
| Walking (stays in place) |  | €62–305 per km walked (base €133, bottom-up), every 2–3 years | **€0.3–2.2M (base €0.78M)** | **€21–153 (base €53)** | Structural condition, but blind between walks |

**How to read it:** VCV is an **added** cost on top of walking, as Fingrid asked. Flying at least once a year costs about half the satellite service and less than a helicopter, and the gap widens with fixed-wing. A bought drone service can cost the same per km, but it delivers images on a fixed cycle rather than ranked findings, so Fingrid's experts would still have to look through everything. Flying the whole network **twice** a year raises the total to about €1.1M (€79/km), close to the satellite price. **Once a year plus risk areas is the sweet spot.**

### 5. Margin: Fingrid alone versus scale

| Stage | Line-km | Revenue | Cost to serve | **Gross margin** |
| --- | --- | --- | --- | --- |
| Fingrid alone, €20/km | 14,500 | €290k | €140–210k | 28–52% |
| **Fingrid alone, €30/km** | 14,500 | €435k | €140–210k | **52–68%** |
| + Elering and Litgrid (€30) | 26,900 | €0.81M | \~€270k (shared platform, \~€4/km marginal, assumption) | \~67% |
| 2031: Nordic and Baltic TSOs + distribution companies | TSOs \~40,000 km + DSOs at €5/km + flown km | \~€3.5M (SOM above) | \~€3/km | \~79% blended |

### 6. Break-even and the team it funds

Assumptions: €80k per fully loaded FTE, plus €100k a year in non-people fixed costs (tools, travel, legal, insurance).

| Scenario | Gross profit | **People it funds** |
| --- | --- | --- |
| Fingrid alone at €30 | €225–295k | **\~2–3** (not yet a company) |
| **Break-even for a 6-person team** (€580k fixed) | Needs \~€0.8M ARR at \~75% margin | Fingrid + 1 Baltic TSO + a few DSOs, in line with the \~€1.2M SOM for 2029 |
| 2031 at \~€3.5M ARR | \~€2.8M | **18 people with \~€0.9M EBITDA (financial model)**, or \~30 at break-even |

### 7. Sensitivity: what moves the numbers most

| Assumption (base) | Low | High | Effect |
| --- | --- | --- | --- |
| Crew output (60 line-km a day) | 40 km: flying €540k, total €67/km | 100 km: €216k, total €45/km | **The biggest driver of Fingrid's total.** Prove it in the pilot |
| Crew-day cost (€1,200) | €900: total €49/km | €1,800: total €67/km | Second biggest. Fingrid's contractor rates decide it |
| Risk share flown twice (20%) | 10%: −1,450 km, −€29k flying | 40%: +2,900 km, +€58k flying | Small: fly risk areas more often if Sentinel justifies it |
| Coverage (1× a year) |  | 2×: total \~€1.1M, €79/km | Pushes us towards the rejected satellite price |
| Our price (€30) | €20: margin 28–52%, 1–2 people funded |  | Below €20 we need several customers to survive |
| Our cost to serve (€140–210k) |  | 3 dedicated FTE (€300k): margin 31% at €30 | Keep QA automated; the feedback loop must cut review time |
| Fixed-wing drones (later) |  | \~300 km a day: flying \~€70k | Total drops to \~€35/km. This is the reason for the fixed-wing roadmap |

**For the pitch, one line:** "Covering every kilometre of Fingrid's grid once a year, risk areas twice, costs Fingrid about €0.8M all in. That is half the satellite service they turned down, and it comes with a checked finding for every change."

**Still to check with Fingrid:** contractor crew-day rates, how many km a crew really covers in a day, and what share of the network counts as risk area. The cost of walking is estimated bottom-up, so it is not an open question.

Sources for flying rates and costs: [DJI Dock 2 specs](https://enterprise.dji.com/fr/dock-2/specs), [Avy x Elia BVLOS proof of concept, Dec 2025](https://avy.eu/use-cases/remote-monitoring/elia), [SPH Engineering cost guide](https://www.sphengineering.com/news/drone-powerline-inspections) (drone $13–30k, $10–20k a year to operate), [PwC for UKRI via Construction Management](https://constructionmanagement.co.uk/remote-drones-could-save-one-third-powerline-inspe/) (BVLOS drones cut line inspection cost 34%), [Fingrid space-based monitoring summary, Dec 2025](https://www.fingrid.fi/globalassets/dokumentit/fi/yhtio/tki-toiminta/transmission-line-monitoring-using-space-based-technologies---summary.pdf).

## Financial model: costs, revenue and growth, 2027–2031

Two models for the deck: a yearly profit and loss, and a growth plan by customer segment. Every number is an assumption built on the pricing, cost-to-serve and market figures above. The spreadsheet version (vcv-business-model.xlsx) has the same numbers with live formulas, so any assumption can be changed.

**Bottom line (team cost calculation, 28 Nov):** we fly our own drones at the start. Costs other than staff are tiny, about €20k a year per 10-drone fleet. Staff cost about €60k per person (Miska), so €180–240k a year for the first 3–4 people. At €30/km, losses stay under about €230k in total, we **break even in 2029**, and EBITDA reaches about €2.4M in 2031 with 15 people.

### 1. Cost model (team calculation)

| Item | Value | Status |
| --- | --- | --- |
| Hardware | 10 drones × €1,000 per drone per year = **€10k a year** | Team calculation |
| Software: data storage and analysis | **€10k a year** per fleet | Placeholder: Lauri to estimate |
| **Costs excluding staff** | **€20k a year per fleet** |  |
| One flight | 25 min at 60 km/h = 25 km | Team calculation |
| One fleet | 10 drones × 1 flight a day = 250 km a day; × 200 flight days = **50,000 flight-km (50,000 flight minutes) a year** | Team calculation |
| **Unit cost** | €20,000 ÷ 50,000 = **€0.40 per flight minute, or per flight-km** | Team calculation |
| Line-km per flight-km | Out and back about 3 flight-km per km of line, so about 16,700 km of line per fleet a year (€1.20 per km of line). Flown one-way with a pickup, up to 50,000 km (€0.40) | Assumption, from Elia's BVLOS trial (261.6 km flown for 85 km of line) |
| **Staff, including drone operators** | **About €60k per person a year**; 3–4 people at the start, so about €180–240k | Miska, 28 Nov. Does not change the customer price |
| Travel, insurance, legal | Not included yet | To add |

One fleet covers Fingrid's whole network once a year if the drones fly out and back; two fleets cover it once a year plus risk areas.

### 2. Profit and loss by year (k€)

|  | 2027 | 2028 | 2029 | 2030 | 2031 |
| --- | --- | --- | --- | --- | --- |
| Customers | 1 (pilot) | 2 | 6 | 12 | 23 |
| **Revenue (ARR)** | **40** | **194** | **1,230** | **1,915** | **3,505** |
| Fleets (10 drones each) | 1 | 1 | 3 | 4 | 7 |
| Hardware (€10k per fleet) | 10 | 10 | 30 | 40 | 70 |
| Software (€10k per fleet, plus 20% of licence revenue) | 10 | 10 | 30 | 60 | 140 |
| **Gross profit before staff** | 20 | 174 | 1,170 | 1,815 | 3,295 |
| Gross margin before staff | 50% | 90% | 95% | 95% | 94% |
| Team (people, incl. drone operators) | 3 | 4 | 6 | 10 | 15 |
| Staff cost (€60k per person) | 180 | 240 | 360 | 600 | 900 |
| **EBITDA** | **−160** | **−66** | **+810** | **+1,215** | **+2,395** |
| EBITDA margin |  |  | 66% | 63% | 68% |
| Cumulative EBITDA | −160 | −226 | +584 | +1,799 | +4,194 |
| Grants (ESA BIC, Business Finland; to check) | 50 | 100 | 100 | 0 | 0 |
| EBITDA after grants | −110 | +34 | +910 | +1,215 | +2,395 |

Revenue is unchanged: €30 per km a year for grid operators, about €7 for distribution companies, now **including the flying**. Fleets needed = km of line flown (TSO km × 1.2 for risk areas, plus a fifth of distribution km) ÷ 16,700.

**Three stages, before staff (steady year, k€):**

| Stage | Revenue | Fleets | Hardware + software | Gross margin before staff |
| --- | --- | --- | --- | --- |
| Fingrid only (14,600 km) | 438 | 2 | 40 | 91% |
| Three grid operators (27,000 km) | 810 | 2 | 40 | 95% |
| Scale, 2031 | 3,505 | 7 | 210 | 94% |

**Funding and break-even:** cumulative losses peak at about **€230k** at the end of 2028, and we **break even in 2029**, the year Fingrid's full contract and the first Baltic grid operators come in. The pre-seed ask can come down to about **€250–350k**: the €230k trough plus a buffer for a slipped contract and for costs not yet counted (travel, insurance, legal). Early grants of about €150k, if we get them, would cut the equity needed further. The risk is that 3–4 people must build the software, sell and fly 10 drones; if Fingrid's contract slips a year, add roughly €250k of losses.

**For the pitch:** Fingrid pays **€30/km all in, about €0.44M a year including flights**. That is under a third of the €1.45M satellite service it rejected. Don't dwell on hardware: say "we bring the drones at the start; the value is the software".

**To check before quoting:** the cost of drones that can carry an inspection camera. The SPH Engineering guide puts drone platforms with payload at $13–30k, so €1,000 per drone per year assumes cheaper drones or a long life. We also need the drone km flown per km of line, and Lauri's software figure.

### 2. Growth by segment

| Segment | 2027 | 2028 | 2029 | 2030 | 2031 | ARR 2031 (k€) |
| --- | --- | --- | --- | --- | --- | --- |
| Fingrid (line-km) | pilot, 50–100 km | 5,000 | 14,600 | 14,600 | 14,600 | 438 |
| Nordic and Baltic TSOs (line-km) |  |  | 12,400 (Elering, Litgrid) | 17,900 (+ AST) | 28,900 (+ Statnett) | 867 |
| Other EU TSOs (line-km) |  |  |  |  | 8,000 (one TSO) | 240 |
| Distribution companies (km) |  | 2,000 (pilot) | 60,000 (3 DSOs) | 120,000 (6) | 230,000 (12) | 1,610 |
| Detection licences via drone operators |  |  |  | 2 partners | 4 partners | 300 |
| Adjacencies (pipelines, rail) |  |  |  |  | first pilot | 50 |
| **Total ARR (k€)** | **40** | **194** | **1,230** | **1,915** | **3,505** |  |
| European SAM (M€) | 433 | 461 | 490 | 521 | 554 |  |
| **Share of SAM** | 0.01% | 0.04% | 0.25% | 0.37% | **0.63%** |  |

SAM is the BIS European overhead-line inspection market ($393M in 2024, 6.4% a year, at €0.92 per $). TSO network sizes are the operators' published figures listed earlier. The number of distribution companies and their km (about 20,000 km each) are assumptions.

**Where growth comes from:** in 2031, distribution companies bring almost half the revenue, and grid operators bring most of the margin and the credibility. Fingrid is the reference customer, not the business.

**Growth potential beyond 2031 (revenue ceilings at today's prices, assumptions):**

| Opportunity | Size | Ceiling for VCV |
| --- | --- | --- |
| All Nordic and Baltic TSOs | \~59,400 km | \~€1.8M a year |
| Finnish distribution overhead lines | \~192,000 km | \~€1.3M a year |
| EU transmission | \~500,000 km | \~€15M a year |
| EU distribution overhead lines | \~5M km (half of 10M km, assumption) | \~€35M a year |
| Pipeline corridors, Europe | \~€1.1bn a year market (TAM above) | New product line; same detection engine |
| Rail corridors, then landslides and ground movement in Central Europe | Not sized | Same engine; ground movement was the mentor's suggestion |
| Border surveillance (future application, Miska) | Finland's eastern border, about 1,340 km (assumption to check) | Same change-detection engine along a corridor; not sized yet |

**Ambition to say on stage:** about €10M ARR by 2033, which is still under 2% of the European inspection market. This is a target, not a forecast.

## Competition and differentiation

The market splits into satellite players who stop at a map and drone players who fly a schedule. Nobody sells the step between: a satellite flag that becomes a drone mission and comes back as a located finding.

&#91;embedded content: competitive map · where to look vs what you get\]

Positions are our reading of each category's offer, based on the table below; use it as the deck's competition slide.

| Category | Who (sourced) | What they sell | Where they stop | What VCV adds |
| --- | --- | --- | --- | --- |
| Satellite vegetation and change monitoring | [LiveEO](https://business.esa.int/news/german-liveeo-secures-significant-investment-0) (DE, €19M raised 2022); [Overstory](https://impactalpha.com/overstory-secures-43-million-to-predict-and-prevent-utility-sparked-fires/) (NL/US, $43M Series B Nov 2025, PG&E); the providers in [Fingrid's ESA pilot](https://www.fingrid.fi/globalassets/dokumentit/fi/yhtio/tki-toiminta/transmission-line-monitoring-using-space-based-technologies---summary.pdf) | Risk maps from satellite imagery, often paid high-res | A map. Someone still has to go and look. Fingrid judged it not worth the cost yet (Dec 2025) | Free Sentinel only as the trigger; the drone confirms on the spot |
| Drone inspection services | [Hepta](https://heptainsights.com/case-study/elektrilevi) (EE; Elektrilevi, Finnish DSOs); Airpelago (flies [Elenia](https://www.sttinfo.fi/tiedote/72196623/sahkoverkon-tarkastuslennot-drooneilla-jatkuvat-elokuun-loppuun-asti?lang=fi)); [sees.ai for National Grid](https://www.nationalgrid.com/powering-future-national-grid-rolls-out-centralised-autonomous-drone-inspections-across-its-network) | Flown inspections plus defect AI, on a cycle or after storms | Fly the whole network on a schedule; nothing tells them where change happened in between | Tells them which km to fly this week; our findings plug into their flights |
| Drone-in-a-box platforms | FlytBase ([Statnett](https://www.flytbase.com/blog/statnett-deploys-first-remote-drone-inspection-with-flytbase)), [Avy (Elia)](https://avy.eu/use-cases/remote-monitoring/elia), Skydio, DJI Dock | Docked drones flown remotely | Hardware and fleet control; range limited to a dock | Mission brain on top: tasking, positioning, findings |
| Crewed aerial survey and LiDAR | MGGP Aero, Vimap, Heliwest ([12,000+ km for Fingrid](https://dlapilota.pl/wiadomosci/mggp-aero/mggp-aero-i-vimap-wykonuja-inspekcje-sieci-przesylowych-w-finlandii)); [Sharper Shape](https://suasnews.com/2022/05/sharper-shape-closes-18-0m-series-b-funding-round-to-accelerate-living-digital-twin-technology-for-utilities) (FI, digital twin) | Full condition survey and 3D model, every few years | Too costly to repeat often, so it misses what happens between surveys | Fills the gap between surveys at a fraction of the cost |
| Foot patrols (status quo) | Fingrid and DSO crews, [every 1 to 3 years](https://www.fingrid.fi/en/grid/maintenance/transmission-lines/) | A trusted close look | Slow: about 10 km of walking to see one spot | Sends the crew straight to the spot |

**What actually sets VCV apart (and what doesn't):**

1. **The loop, not the parts.** Satellite tasking, drone flights and defect AI all exist separately. We are the only offer that turns a free Sentinel flag into a Patrol or Inspect mission and returns a finding with a crew-ready position.
2. **Galileo HAS as the enabler.** Decimetre positioning from the satellites themselves, with no RTK base station or mobile coverage, in remote forest. It makes repeat passes line up for change detection and puts findings where a crew can walk straight to them. Most drone inspection today uses standard GNSS or a local RTK base (our assumption, to check).
3. **Software on drones customers already own.** Elenia, Fingrid and other operators already buy drone flights. We add no airframe to certify and no fleet to run.
4. **Information, not data.** We are not a satellite data reseller. Fingrid's mentor: nobody pays for raw images or global map data pushed through a model, and an 80% answer at €20 beats a 100% answer at €100. We sell checked findings on the customer's own line, at a price the satellite-only service could not reach.
5. **Not unique, be honest:** defect detection AI is becoming standard (Sharper Shape claims 95%+). We compete on where to look and how precisely, not on the model alone.

**Why a cheaper copy can't win:** Fingrid's mentor warned that a satellite service needs no local presence, so a rival from Australia could sell here as easily as we could sell there. The same product with the same concept becomes a price war, and the customer picks the cheapest. Selling satellite change maps is exactly that commodity. What we defend instead:

- **Located drone findings, not maps.** Each finding carries a Galileo HAS position and a close-up from a flight over the customer's own line. A remote satellite seller cannot produce this.
- **The feedback loop and Nordic data.** Every finding an expert confirms or rejects trains both the model and the Sentinel ranking. The first operator working with Fingrid owns the labelled Nordic forest-corridor data.
- **The operating concept.** Missions fit Fingrid's contractor workflow and its drone-in-a-box pilot: who flies, who reviews, who gets sent. Switching means retraining people, not swapping a data feed.
- **EU sovereignty and security.** Galileo with OSNMA authentication, Copernicus data and EU hosting suit critical infrastructure under the CER rules, where line data is sensitive. That TSOs prefer EU-controlled services is our assumption, to check.

**Keep the scope tight:** the mentor's advice is to pitch what the technology does, not a list of everything it could detect. Once detection works, "milk pipes or milk cans" is the same technology. On stage we show one customer and one job: new structures and activity near Fingrid's lines.

## Go-to-market and roadmap

We land Fingrid with a co-funded pilot, then use it as the reference for the Baltic and Nordic TSOs, and only then go Europe-wide.

&#91;embedded content: go-to-market roadmap · 4 phases, 3 gates\]

The pilot is the next step, so it carries the accent. Each gate is what we must prove before spending on the next phase.

**Channels and partners:**

- **Direct to TSOs** for the subscription. Few buyers, big contracts, long cycles: we use Fingrid as the reference everyone else checks.
- **Drone operators** (Heliwest, Hepta-type firms) fly for customers who don't run their own drones, and license our detection models for their fleets. They already hold BVLOS experience and tender relationships.
- **Funding the pilot without dilution:** CASSINI Business Accelerator, ESA Business Applications (Kick-start), EUSPA calls, Business Finland. The Galileo and Copernicus core makes us eligible for all of them.
- **Credibility partners:** FGI/National Land Survey (HASlib for Galileo HAS), Traficom for the BVLOS risk assessment.

## Risks, assumptions and open questions

The biggest risk is a jury question we can't answer, not a technical one: price, who buys, and what is real in the demo. Have one-line answers ready for each row.

| Risk or jury question | Our answer | Status |
| --- | --- | --- |
| "Fingrid already tried satellites and dropped it." | They tested satellites as the inspector. We use free Sentinel only to rank where to look, and the drone's ML does the inspecting | Strong, sourced |
| "Sharper Shape and Hepta already do drones and AI." | They fly fixed cycles over everything. We fly where change happened and tag each finding with a Galileo HAS position | Strong |
| "How accurate is your ML?" | Not trained on real Fingrid data yet. Industry tools report 95%+ on component recognition; the pilot's job is to measure ours | Honest limit, say it first |
| "What in the demo is real?" | Real: line routes, Copernicus data, today's flight footage, the navigation filter. Simulated or sample, labelled: Sentinel findings, the link. Check what is real against the plan before the pitch | Say it in the pitch |
| False alarms waste crew time | Satellite flags are only a ranking; a crew goes out only after the drone confirms. Track false alarms per week in the pilot | Medium |
| BVLOS permits take time | EU-wide SORA process; Traficom mentor; customers' own drone teams and contractors already hold approvals; our software adds no new airframe to certify | Medium |
| Long TSO sales cycles | Co-funded pilot first; the CER deadline (mid-2027) pulls budgets forward | Medium |
| Rule 8.8 (no security-sensitive entries) | Frame as civilian grid maintenance and resilience. No defence language | Must follow |
| "Isn't this just reselling satellite data?" | No. Free Sentinel only picks where to fly. What we sell is a checked finding on their own line, at a price the satellite-only service could not reach | Strong, mentor's own words |
| "Satellite change detection is full of false alarms." | Yes, seasons fool it (grass turning brown). So satellite only ranks areas; the drone ML looks for shapes such as new structures or machines, and an expert confirms each finding | Strong |
| "Will drones be banned over power lines?" | Fingrid's mentor knows of no plans, and a ban could not be enforced over hundreds of thousands of km. Fingrid and its contractors fly today | Mentor-checked |
| "A cheaper rival can sell this from anywhere." | Satellite maps can be sold from anywhere. Located drone findings, Fingrid's confirmed labels and a concept built around its contractors cannot. Galileo and Copernicus keep it EU-controlled for critical infrastructure | Key answer, practise it |
| "Your system will flag every shed in the corridor." | No. The first sweep sets a baseline and we report only what is new, moved or gone, as Fingrid's brief requires | Core design |
| "Can you hit 2 × 2 × 1 m, 1 m accuracy and 95%?" | Not with satellites at an affordable price. With drone imagery at a few cm per pixel and 3D, yes in principle; the pilot measures it against Fingrid's targets | Honest: target, not proven |
| "The brief asks for satellite imagery. Why drones?" | The brief says solutions could combine satellite imagery, automated analysis and AI to find changes that need further inspection. Sentinel does that triage for free; the drone is the further inspection and gives the 2 m accuracy satellites can't at this price | Strong, practise it |

**Assumptions to confirm (in order of impact on the pitch):**

- [ ] Km walked per year (walking cost is estimated bottom-up at \~€133 per km walked, so it is not an open question)
- [ ] €30 per km a year holds up in a real budget discussion (mentor named €20–30)
- [ ] Buyer is grid maintenance, with security as co-sponsor
- [ ] Drones need to fly only 10–20% of km per year once Sentinel ranks the stretches, and ML findings are accurate enough to send crews on
- [ ] Distribution price of €10 per km per year, and half of EU distribution line being overhead (market sizing)

**Validated with Fingrid on 28 Nov:** walking on a risk-based cycle of up to 3 years; no satellite service in use; helicopters dropped in 2005; a price ceiling far below €1.5M a year; drone capability coming; the gap between inspections is what they care about. **Still open:** who owns the budget. The cost of a walked km is now estimated bottom-up (about €133).

**Questions for the Fingrid mentor at 14:00:**

1. How many km do you walk a year?
2. Who would own a budget for this: maintenance, security, or both?
3. If a drone confirmed a change within a day of a satellite flag, would you send fewer crews, or the same crews faster?
4. What would a 6-month pilot have to show for you to buy?

## Pitch deck outline (3 minutes)

Five slides, one idea each, with the demo as the centre. Seconds add up to 180.

| # | Slide | What it says | Seconds |
| --- | --- | --- | --- |
| 1 | Problem | "Fingrid must know what is on its 14,600 km of line at all times, but walks each km only every 2 to 3 years. A structure built under a line the day after an inspection stays unseen until the next walk." | 25 |
| 2 | Solution | "Galileo HAS and ALAN on Copernicus maps let a drone inspect lines in forests and remote areas, instead of someone walking 10 km." One picture: Plan (Sentinel ranks risk areas), Fly (Patrol or Inspect on the operator's own drone), Report (findings on a risk-coloured map, each with a close-up). Sold as software, not hardware | 30 |
| 3 | Demo | Plan view (ranked stretches), then Fly view with today's real footage: two Patrol passes, the moved object flagged as a finding on the map with its position and close-up, then the Inspect orbit around it. This is the "proof it could work" the jury wants | 60 |
| 4 | Business | €30 per km a year, all in: about €0.44M for Fingrid, in the range their mentor named and under a third of the satellite service they rejected. Sold as more knowledge and less risk, not as savings. Start with a €30–50k pilot; then Baltic TSOs and Nordic distribution companies, inside a €2bn-a-year European inspection market | 40 |
| 5 | Why us, the ask | Free EU satellites make it affordable where Fingrid's satellite-only pilot was not. Ask: a pilot stretch with Fingrid | 25 |

**Practice tips for tonight:**

- Rehearse the demo path until it runs in 60 seconds with no clicks wasted. It is the proof that wins the room.
- Say the honest limit before anyone asks: "Findings in the demo are simulated; the maps, lines and positioning are real."
- Keep competitors and market sizing for Q&A, not the slides. Time each run.
