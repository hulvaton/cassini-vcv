# Tech handover

From the product lead to the tech lead, Fri 27 Nov 2026, late evening. **This replaces [tech-lead-checklist.md](tech-lead-checklist.md).**

> Everything here is a working plan until the mentors and Fingrid confirm it. The product and business leads are still refining it tonight, so expect changes. Where this says "you decide", you do.

## Update, Sat 28 Nov early morning

Two things were built overnight. Neither replaces your decisions below; take what is useful.

1. **The satellite-only test (E50) and a simulated patrol (E51)** are in `alan-vcv` on the branch `overnight/satellite-only-test`, not merged into `main`. Read `docs/satellite-only-test.md` there. In short:
   - **At patrol height (100–150 m), a single view can't place the drone on Sentinel-based maps.** About 1 view in 10 is right and 1 in 5 confidently wrong.
   - **The forest pattern itself is unique enough even at 120 m** (81 %, none wrong, when the view is cut from the map). The weak link is how well a 10 m view agrees with the map. Real drone photos may do better; only real flights can tell.
   - **From 400 m up it works if the search is small:** 66–72 % right at 400 m and 82–85 % at 600 m, with a 300 m search. Galileo keeps the search small.
   - **Wrong fixes slide along the line, not across it** (median sideways error 11–16 m). Counting pylons, whose positions are known, could pin the position along the line.
   - **ALAN's own matcher now runs on Copernicus data** (`alan/refmaps.py`, `ALAN_MAP=worldcover`; done Saturday morning). Flown 21 km along the line with no satellite positioning at all (E52):
     - at 400 m on a winter Sentinel-2 scene it stayed within 50 m for 19 of 21 km, with no confidently wrong fix;
     - at 120 m it found no fix, but never a wrong one either.
   - **Proposed design:** when Galileo is lost, climb from 120 m to 400 m to re-fix, then come back down. In the simulation this keeps the uncertainty under about 26 m (1 sigma) over 4 km. Staying at 120 m it reaches 61 m, and the filter accepted one confidently wrong fix.
2. **The console now has Plan and Fly views** (`frontend/`; run `npm run dev`).
   - **Plan** ranks stretches to fly first. The findings are samples.
   - **Fly** replays a simulated 20 km patrol of the Kymi–Yllikkälä 400 kV line. It shows the position source, the uncertainty from ALAN's filter, Galileo authentication, the link state, and when each report reaches the operator.
   - The replay reads `frontend/public/mock/mission.json`, written by `e51_patrol_mission.py`. Its format is the draft sketched in section 8; change it as you like.

## 1. What changed today

- **Dropped:** shadow-fleet and subsea-cable early warning (the sea idea).
- **New:** autonomous drone patrols along power lines, with **Fingrid as the case example**. The pitch has to show how the idea scales across Europe.
- **Why:**
  - Three mentors pushed us to use European space tools head-on: Galileo HAS, and Copernicus Sentinel-1 and Sentinel-2.
  - Fingrid's own challenge asks for power-line surveillance.
  - **ALAN** is an asset nobody else in the room has. It is the product lead's drone navigation project from before the hackathon, and it keeps a drone flying when satellite positioning is jammed.

Mentor quotes: [mentor-notes.md](mentor-notes.md). Decision log: [decisions.md](decisions.md).

**The product in one line:** satellites pick the stretch, Galileo flies it, and ALAN keeps flying when Galileo is jammed.

## 2. The product: plan, fly, report

| Step | What happens | Space data |
|---|---|---|
| **Plan** | Find what changed near the lines since the last pass: felling, digging, new tracks, machines. Rank the stretches as "fly first". | **Copernicus:** Sentinel-1 radar works in the dark and through cloud, which matters in a Finnish winter. Sentinel-2 is optical, every few days when the sky is clear. |
| **Fly** | A drone flies the ranked stretch on its own and photographs the line and its surroundings. | **Galileo:** HAS for a position accurate to decimetres, OSNMA to detect spoofed signals. **ALAN** runs alongside as an independent check and takes over when Galileo is jammed. |
| **Report** | Findings reach the operator with a precise position and a photo, during the flight for urgent ones and after landing for the rest. See section 4. | A satellite link as backup where there is no mobile coverage |

**Who uses it (hypothesis):** Fingrid's line inspection and security people. What Fingrid told us:

- the threat is people, acting on purpose or by accident;
- inspection is done on foot;
- satellite imaging is too expensive and too slow.

Our answer:

- the free Sentinel data only decides **where** to look;
- the drone is the cheap, fast eye;
- people still go out, but to where the drone points.

## 3. Navigation: Galileo and ALAN together

Galileo is the primary position source. ALAN matches the drone's downward camera against a map of forest and open ground, and runs all the time, not only as a fallback.

| Situation | Position from | What the console shows |
|---|---|---|
| Normal | **Galileo HAS** (target 20 cm after the solution settles, which takes minutes) or the Galileo open service (1–2 m) | "Galileo HAS, authenticated" |
| Spoofing suspected: OSNMA fails, or Galileo and ALAN disagree | ALAN + inertial sensors; GNSS is distrusted | "Spoofing suspected, GNSS ignored" |
| Jammed: no GNSS | ALAN + inertial sensors | "Jammed, ALAN navigating" |
| ALAN finds no fix either (featureless ground) | Inertial sensors only; uncertainty grows | Growing uncertainty circle, then the lost-position rule: continue to a distinctive spot, circle until found, or turn back |

Why the cross-check matters even with OSNMA: OSNMA proves the navigation message came from Galileo. It does not stop every attack on the signal itself, for example a recorded genuine signal replayed later. An independent position from the camera closes that gap.

A thought on geometry: a cleared line corridor gives a strong forest/open edge, which pins the drone's position **sideways**. Along the line it looks the same for kilometres, so the fixes **along** the line come from crossings: roads, lakes, field edges.

**Facts checked tonight:**

- HAS Initial Service has been running since 24 Jan 2023. Full Service is targeted for 2027.
- HAS is broadcast on Galileo's E6 signal, so the drone needs an E6-capable receiver. Alternatively the corrections come over the internet (HAS Internet Data Distribution, Ntrip, after free registration).
- Open tools exist: **HASlib**, from the Finnish Geospatial Research Institute at the National Land Survey (a nice Finnish link for the pitch); GHASP; BKG's BNC.
- OSNMA Initial Service was declared on 24 July 2025.

**The honest limit, from ALAN's own earlier tests:**

- Matching against 10 m satellite maps worked only from several hundred metres up.
- Line patrols fly much lower: 120 m is the ceiling in the open category, and real patrols probably fly lower still.
- At low altitude ALAN has relied on the national laser forest map. **We don't use that this weekend**, because the hackathon is about space data.
- So the main experiment is to **measure where satellite-only maps stop working**, and say so plainly. The product lead will share specific numbers from ALAN separately, if we use them.

## 4. Comms: how the drone talks to the operator

**Principle: the link is for reporting, not for flying.** The drone flies the patrol and returns without any link. A lost link delays reports, never the flight.

| Layer | When | Size | Link |
|---|---|---|---|
| **Heartbeat:** position, position source, uncertainty, battery, health | Every few seconds in flight | About 100 bytes | Mobile network (4G/5G) first; satellite messaging where there is no coverage |
| **Finding alert:** "excavator 14 m from tower 212", precise position, time, thumbnail | The moment it is found | Kilobytes over mobile; text and coordinates only over satellite | Same as above |
| **Full data:** all photos, the flight log | After landing | Gigabytes | Wi-Fi or cable at the base |

- **The pilot's command link** is the separate radio or mobile link that aviation rules require for flying beyond sight. It belongs to the flight controller and isn't our product.
- **When the link drops:** keep flying the plan, queue the alerts, send them when the link returns, and upload everything after landing.
- **Interference is itself a finding.** The drone logs where GNSS or the link was jammed, which builds a map of interference along the grid. Fingrid's security people would want that.
- **Satellite links:**
  - **Today:** a commercial low-orbit messaging modem for the small packets. Which one fits our airframe is still to check.
  - **EU, on the roadmap slide:** GOVSATCOM has pooled governmental satellite capacity since January 2026. IRIS², the EU's secure constellation, targets governmental services around 2030. Both are EU Space Programme components, which helps the relevance score.
- **For the demo the link is simulated.** The console shows:
  - the link state along the route (mobile, satellite or none);
  - alerts arriving during the flight;
  - queued alerts flushing when the link returns;
  - the full report after landing.

## 5. How it scales across Europe

The pitch has to argue this convincingly. Here is the argument, with the facts checked tonight:

1. **The space parts already cover Europe, free.** Galileo (HAS, OSNMA, the open service) and Copernicus are the same in every country, so there are no per-country data deals.
2. **There is a lot of line to patrol:**
   - Fingrid has about 14,500 km of lines (2023): 5,400 km at 400 kV, 1,000 km at 220 kV and 7,600 km at 110 kV.
   - ENTSO-E has 40 transmission operators in 36 countries, with about 500,000 km of lines by its own figure.
   - Distribution grids, railways and pipelines are the next markets.
3. **One set of drone rules.** EU drone regulation (EASA) applies in every member state. Flying beyond sight falls in the "specific" category, which requires a risk assessment and an authorisation. We'll check the details with the Traficom mentor.
4. **A legal push.** The EU Critical Entities Resilience Directive requires energy operators designated as critical entities to assess risks and take resilience measures. *To verify:* the date by which member states had to designate those entities, which we believe was July 2026.
5. **Jamming concentrates on the EU's eastern flank:** Finland, the Baltic states, Poland. That is the first market, where ALAN's fallback is a must-have. Elsewhere it is an integrity check.
6. **What doesn't scale for free (say it before the jury does):**
   - ALAN is tuned for boreal forest and snow, and other landscapes need testing;
   - flight permits are per operator and per operation;
   - mobile coverage varies.

Path: Fingrid, then the Nordic and Baltic transmission operators, then the rest of Europe.

## 6. What we demo on Sunday

A software demo in the console (`frontend/` in this repo), reusing the Land view and the bulletin look ([../DESIGN.md](../DESIGN.md)). Three views:

1. **Plan:**
   - real 400 kV lines (OpenStreetMap);
   - stretches flagged from Sentinel data and ranked "fly first", real if we manage, labelled samples if not.
2. **Fly:** a mission replay along a real line, showing:
   - the drone's track;
   - the position source at each moment (Galileo HAS, open service, ALAN, inertial only);
   - the uncertainty;
   - the link state;
   - alerts arriving during the flight.
3. **Report:** findings with a precise position and a photo, plus the evidence sheet.

Everything simulated carries a label saying so, as in the console today.

**Space data we want to be able to claim honestly in the submission:**

- **Copernicus:**
  - ALAN's reference map along the stretch, built from WorldCover or Sentinel-2;
  - if possible, one real Sentinel-1 or Sentinel-2 change near a line, such as a felling.
- **Galileo:**
  - HAS and OSNMA behaviour in the simulated mission;
  - stretch goal: real HAS corrections processed with HASlib against a public reference station's recordings, to show HAS against the open service. Check first that open data for this exists.

**A suggested demo stretch:**

- ALAN's public test corridor runs from Utti to Ilomantsi.
- Fingrid's Koria substation is right next to Utti.
- The console's line data currently stops just west of Utti (at 26.86° E). Widen the OpenStreetMap area east to cover Koria and Utti, then pick a stretch of 400 kV line inside the corridor. ALAN's tools and maps already cover that area.
- The far end, Ilomantsi, is at the eastern border, which suits the jamming story.

## 7. Repos

| Repo | What | Access |
|---|---|---|
| [`hulvaton/cassini-vcv`](https://github.com/hulvaton/cassini-vcv) | Product, docs, the console, the pitch | Private. The product lead invites you. |
| [`hulvaton/alan-vcv`](https://github.com/hulvaton/alan-vcv) | ALAN's navigation code for the hackathon. **Its first commit is ALAN as it stood on 13 Nov: that is the pre-existing work.** Everything after it is weekend work. | Private. The product lead invites you. |
| ALAN's original repo | Untouched, not shared | — |

Read `alan-vcv`'s README before touching it. It lists what was left out and why, the data sources, and the rules. In short:

- business documents, results and real-flight experiments stay out;
- space data first;
- a confidently wrong position fix is the critical failure.

**The submission must say plainly what existed before the weekend and what we built during it.** The first commit makes that easy. Don't squash it away.

## 8. Your first morning

**Decide** (these are yours):

- [ ] **Where to run ALAN.** The product lead's Windows PC has the GPU and the cached maps, and can be reached by a remote session from the morning. Or use this Mac: WorldCover and Sentinel-2 download without an account (see the alan-vcv README), and the laser maps aren't needed.
- [ ] **Backend or files.** The simplest offline demo is the console reading precomputed JSON files (a mission replay and findings), with no server at all.
- [ ] **The replay format.** A starting sketch is below. Change it freely and write the result down as `docs/api-contract.md`.
- [ ] **`CLAUDE.md` for this repo:** the shared rules for both coding agents.

**Build** (a suggested order; yours to change). Steps 1–3 of the original list were done on Saturday morning, on the `alan-vcv` branch `overnight/satellite-only-test`:

- ~~Make the matcher's reference map pluggable~~: done. `alan/refmaps.py`; ESA WorldCover with `ALAN_MAP=worldcover`. A Sentinel-2 camera (`SentinelCamera`) lets the whole stack run without aerial photos.
- ~~Altitude sweep with satellite-only maps~~: done (E50), and the real matcher and filter flown along the line (E52).
- ~~Simulate one patrol mission~~: done (E51). The console plays it.

What's left, roughly in order of value:

1. **Review the branch** and merge it into `main` if it holds up. Its first commit is untouched.
2. **Real drone photos against WorldCover.** Everything so far uses 10 m Sentinel-2 views as stand-ins for the camera. ALAN's real test-flight photos are on the product lead's PC. Running them against WorldCover answers the biggest open question: do real photos do better at low altitude?
3. **A second satellite map**: forest/open classified from a fresh, same-season Sentinel-2 scene, next to WorldCover 2021.
4. **One real Sentinel-1 or Sentinel-2 change near a line**, for the Plan view.
5. **Pylon counting** for the position along the line (E50: the satellite map pins the drone sideways but not along the line).

**Starting sketch of the mission replay** (one JSON file per mission):

```jsonc
{
  "missionId": "koria-utti-demo",
  "simulated": true,
  "line": { "id": "osm-…", "name": "…", "voltageKv": 400 },
  "samples": [  // one per second
    { "t": 0, "lon": 26.9, "lat": 60.9, "altM": 100,
      "source": "galileo_has",      // galileo_has | galileo_os | alan | inertial
      "sigmaM": 0.3,                 // 1-sigma horizontal uncertainty
      "osnma": "ok",                 // ok | failed | unavailable
      "link": "mobile" }             // mobile | satellite | none
  ],
  "events": [
    { "t": 410, "kind": "jamming_start" },   // jamming_end, spoofing_suspected, link_lost, link_back, landed
    { "t": 655, "kind": "finding", "findingId": "f1" }
  ],
  "findings": [
    { "id": "f1", "t": 655, "lon": 26.95, "lat": 60.92, "sigmaM": 0.3,
      "kind": "excavator", "photo": "f1.jpg", "sentAt": 655, "via": "mobile" }
  ]
}
```

## 9. Deadlines (Espoo time)

| When | What |
|---|---|
| Sat 14:00 | Mentor interviews. Join one if you can: team quality is a third of the score. |
| Sat 22:00 | Feature freeze |
| Sun morning | `docs/space-data.md` and the "APIs and libraries used" list for the submission form |
| Sun 12:30 | Submit (hard deadline 13:00). Pitches start at 13:45. |

## 10. Things to keep in mind

- **Rule 8.8:** the hackathon excludes security-sensitive applications from prizes. The product is civilian: grid resilience and aviation safety.
- **EUSPA may publish information about winning entries.** Keep anything we wouldn't want public out of the submission and out of any repo we link to it.
- **Competition:** Sharper Shape (Finnish) already does drone power-line inspection. Our difference is navigation that survives jamming, plus satellite tasking of where to fly.
- **Out of date in this repo** (each carries a banner): [PRODUCT.md](../PRODUCT.md), [prompts/fable-mvp-prompt.md](../prompts/fable-mvp-prompt.md), [research-brief.md](research-brief.md), [data-sources.md](data-sources.md), [tech-lead-checklist.md](tech-lead-checklist.md), and the Sea view and `frontend/src/types.ts` in the console.

## Sources for the facts above

- Galileo HAS: [GSC, What is Galileo HAS?](https://gsc-europa.eu/galileo/services/galileo-high-accuracy-service-has), [GSC HAS info note](https://www.gsc-europa.eu/node/7711), [HAS Internet Data Distribution](https://www.gsc-europa.eu/node/7397), [HASlib at the National Land Survey](https://www.maanmittauslaitos.fi/en/haslib)
- Galileo OSNMA: [EUSPA, OSNMA now available](https://www.euspa.europa.eu/newsroom-events/news/testing-operations-galileo-osnma-service-now-available-users), [EUSPA OSNMA page](https://www.euspa.europa.eu/galileo-osnma)
- Fingrid: [Electricity system of Finland](https://fingrid.fi/en/grid/development/electricity-system-of-finland)
- ENTSO-E: [Who we are](https://www.entsoe.eu/about/inside-entsoe/who-we-are/)
- GOVSATCOM and IRIS²: [ESA, IRIS² reinforced and accelerated](https://www.esa.int/Applications/Connectivity_and_Secure_Communications/IRIS2_reinforced_and_accelerated_as_implementation_advances), [European Commission, IRIS²](https://defence-industry-space.ec.europa.eu/eu-space-policy/iris2_en)
