# Research brief (27 Nov 2026)

> **Partly out of date since the pivot on Fri 27 Nov.** The hackathon sections (rules, judging, past winners) still apply. The shadow-fleet domain sections describe the earlier direction. Current plan: [tech-handover.md](tech-handover.md).

## TL;DR

The scoring backs our instinct that a clear product beats a tech demo: the rubric has no technical-complexity criterion. But "an ML model that detects the shadow fleet" is the wrong product:

- the fleet is already listed publicly;
- dark-vessel trackers already exist, including free ones and one past CASSINI winner;
- there are no labels to train anything credible in 36 hours.

Keep the topic and point it at a buyer who loses tens of millions per incident. **Subsea infrastructure owners** are that buyer, and Fingrid sponsors and mentors at the Espoo hub.

## The hackathon

- **Theme:** 12th CASSINI Hackathon, "EU Space for Peace and Resilience".
- **Challenges:**
  1. Cybersecurity for space-based strategic enablers.
  2. Space-enabled crisis response and civil resilience.
  3. Countering transnational crime and terrorism with space data. This is our main fit.
- **Espoo local challenge:** "Resilient Finland – Space-enabled Critical Infrastructure and Command in a Hybrid Crisis". It was co-created by the Ministry of the Interior, Fingrid, NESA and Erillisverkot, and about 10 Fingrid people are listed as mentors. It is formally a sub-challenge of Challenge 1, and it asks for cheap, continuous satellite monitoring of power-line corridors on land.
- **Sponsors and mentors:** Fingrid, Saab, NESA, Finnish Defence Forces, Traficom, CGI, Aalto, Tampere University, ESA BIC, ESA Phi-Lab and others.
- **Prizes:** a €5k local pool, plus a place at the online Demo Day on 2 Dec. The top three there get €5k / €3k / €1k and 6 months of mentoring.
- **Scoring:** three criteria, each scored 0–5:
  - relevance of the prototype and business idea (also the tie-break);
  - innovativeness and value for customers;
  - quality of the team.
- ⚠️ **Rule 8.8:** security-sensitive applications cannot be awarded a prize. Keep the product civilian, based on open data and de-escalatory ("call the ship", not "target the ship").
- **Caveat:** the Rules of Contest PDF we read is the 2024 version (editions 7–10). Confirm with Ultrahack that the criteria are unchanged.

## What past winners have in common

- **8th, Defence & Security 2024:** SpaceGuardian (SI) won with a subscription SaaS for satellite collision avoidance. Other winners did GNSS spoofing detection and drone navigation without GPS.
- **10th:** Avalanche Detectors (BG), using Sentinel-1 and Sentinel-2.
- **11th, Water 2026:** Viadrus AI (PL), detecting water leaks for utilities.
- **The pattern:** one named user, one pain, a simple use of Copernicus or Galileo, and a SaaS model. Nobody won on ML sophistication.
- ⚠️ **SheerSea** (IT, Water 2026) is in the winners portfolio. It detects dark vessels and pollution from SAR, AIS and OSINT. EUSPA judges have therefore already rewarded "a dark-ship detector", so that can't be our headline.

## The domain in numbers

- The EU sanctions list has **about 673 shadow-fleet vessels** after the 21st package (Jul 2026).
- There were **at least 8 incidents** of damage to Baltic subsea cables or pipelines between Oct 2023 and Jan 2026 (Centrum Balticum).
- **Estlink 2** (Eagle S, 25 Dec 2024) lost 650 MW for about 6 months, and the repair was estimated at €50–60M (Yle). Fingrid and Elering announced they would sue the shipowner.
- **Fitburg** (31 Dec 2025) damaged the Helsinki–Tallinn telecom cable, and police say its anchor dragged for tens of kilometres.
- Windward's Q2 2026 report says investigations mostly pointed **away from sabotage** as the main cause, towards old ships and poor crews. That helps our pitch: the operator pays either way, so we never need to prove intent.
- Sentinel-1C and 1D have been the operational pair since mid-2026. They revisit about once a day, and data arrives hours after the pass. **SAR is not real-time.**

## Competition

| Who | What | Gap we can use |
|---|---|---|
| Windward | Cable protection for TSOs: AIS plus SAR and RF, and post-incident reconstruction | Enterprise and global, price on request |
| NordicWarden (NO) | Free live map with sanctions, cable crossings, anchoring events, and Sentinel images for members | A public-awareness tool with no operator workflow |
| AISGuardian (Helsinki), cableWatch, The Cable Report | Hobby or open-source AIS cable alerts | AIS only. AISGuardian's dashboard is offline because of hosting cost |
| Global Fishing Watch | Free API for dark vessels and SAR detections | Non-commercial use only |

**Implication:** the map is commoditised. Our product is the **operator workflow**: private asset routes, then tuned and explainable alerts, then a recommended action, then an evidence pack. It is backed by Sentinel-1 for ships that switch AIS off.

## Assumptions we challenged

1. **"Detect the shadow fleet."** That part is solved, because the fleet is listed. The open question is what a risky ship is doing over *my* asset right now.
2. **"ML model."** About 8 incidents means there are no labels. Explainable scoring is more credible to operators and courts. If we use ML, it belongs in SAR ship detection.
3. **"Satellites spot it."** AIS is the real-time trigger. SAR is the dark-vessel sweep and the evidence.
4. **"Arctic and Baltic."** We only cover the Gulf of Finland. Terrestrial AIS barely reaches the Arctic, so the Arctic goes on an expansion slide.
5. **"Sabotage."** We frame the risk as negligence *or* sabotage, because the operator pays either way.
6. **"Simple product."** Simple doesn't mean dots on a map. We need one sharp moment, the incident replay, and quotes from customers.

## Sources

- CASSINI: [tools](https://www.cassini.eu/hackathons/node/104) · [12th edition](https://www.cassini.eu/hackathons/node/106) · [Finland hub](https://www.cassini.eu/hackathons/Finland) · [winners portfolio](https://www.cassini.eu/hackathons/portfolio) · [Participant Playbook](https://www.cassini.eu/hackathons/sites/default/files/2026-10/Participant%20Playbook_12th%20CASSINI%20Hackathon.pdf) · [Rules of Contest](https://www.cassini.eu/hackathons/sites/default/files/2024-09/Rules%20of%20Contest%20-%20Cassini%20Hackathons%20Prize%20after%20Corrigendum%201.pdf)
- Winners: [8th](https://www.euspa.europa.eu/newsroom-events/news/8-cassini-hackathon-winners) · [10th](https://www.euspa.europa.eu/newsroom-events/news/meet-10th-cassini-hackathon-winners) · [11th](https://www.euspa.europa.eu/newsroom-events/news/space-water-turning-tide-satellite-tech)
- Domain: [Centrum Balticum BSR briefing 8/2026](https://centrumbalticum.org/bsr-policy-briefing-8-2026) · [21st sanctions package](https://gcaptain.com/eu-targets-russian-shadow-fleet-banks-and-crypto-in-sweeping-21st-sanctions-package/) · [Yle: Estlink 2 repair cost](https://yle.fi/a/74-20163677) · [Estlink 2 restored](https://www.helsinkitimes.fi/finland/finland-news/domestic/27201-estlink-2-power-link-restored-after-six-month-outage.html) · [lawsuit vs shipowner](https://offshore-energy.biz/shipowner-to-be-taken-to-court-over-damage-of-finland-estonia-subsea-link) · [Fitburg anchor drag](https://www.themoscowtimes.com/2026/01/04/vessel-coming-from-russia-dragged-anchor-before-subsea-cable-damaged-finnish-police-a91603) · [Sentinel-1C/D configuration](https://dataspace.copernicus.eu/node/4010)
- Competition: [Windward TSO](https://windward.ai/industries/transmission-system-operators/) · [Windward Q2 2026 cables report](https://windward.ai/knowledge-base/q2-2026-undersea-cables-risk-report/) · [NordicWarden](https://nordicwarden.no/) · [AISGuardian](https://www.lopez.fi/projects/aisguardian) · [GFW API](https://globalfishingwatch.org/our-apis/documentation)
