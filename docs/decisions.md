# Decisions

> **Everything here is a working assumption until mentors validate it.** Update this file after each mentor chat.

## Pivot (Fri 27 Nov, evening)

- **Dropped:** shadow-fleet and subsea-cable early warning. The console in `frontend/` stays in the repo; its land view ("where to walk first") may be reused.
- **New direction:** autonomous drone patrols along Fingrid's power lines, built on ALAN, the product lead's existing drone navigation project (kept in its own private repo).
- **Why:** mentors pushed for European space tools used head-on (Galileo HAS, Copernicus Sentinel-1 and -2), Fingrid asked for power-line monitoring, and ALAN is a working asset nobody else in the room has. Notes in [mentor-notes.md](mentor-notes.md).
- **Decided later the same evening** (working plan; details in [tech-handover.md](tech-handover.md)):
  - **Roles:** Copernicus Sentinel-1 and -2 pick where to fly; Galileo HAS and OSNMA are the primary positioning; ALAN runs alongside as a cross-check and takes over when Galileo is jammed.
  - **Case and scale:** Fingrid is the case example, and the pitch must argue how it scales across Europe.
  - **Space data only:** no laser maps in the hackathon build unless we really need them later.
  - **Comms:** the link is for reporting, not for flying. Heartbeat and urgent alerts go over mobile, with satellite as backup; full data is uploaded after landing. The link is simulated in the demo.
  - **ALAN copy:** a code-only snapshot in the private repo `hulvaton/alan-vcv`, with no history, business documents or results. Its first commit is the pre-existing work, and later commits are weekend work. The product lead may add selected results later.
- **Still open:** Fingrid's validation; the demo stretch; whether we need a backend; the replay format (tech lead).

Everything below this line is from before the pivot.

## Working assumptions (may change)

| # | Decision | Why |
|---|---|---|
| 1 | Espoo hub | Confirmed |
| 2 | Gulf of Finland only, no Arctic | Free AIS barely covers the Arctic, and 36 h requires focus |
| 3 | The product is an operator workflow, not a shadow-fleet map | The map already exists (Windward, NordicWarden, open-source trackers) |
| 4 | Explainable rule-based risk score instead of a trained ML classifier | About 8 incidents means no labels, and operators and courts need reasons |
| 5 | AIS is the real-time trigger; Sentinel-1 is the dark-vessel sweep and the evidence | SAR revisits about once a day and arrives hours after the pass |
| 6 | Incident replay is the hero moment of the demo | "The operator would have had N minutes" is the clearest value statement |
| 7 | Civilian and de-escalatory framing, open data only | Rule 8.8: security-sensitive applications can't win a prize |

## Open

### A. Who is the customer? (decide after the mentor chats on Fri/Sat)

**Option 1: subsea infrastructure owners** (current default in the prompt)
- **Buyers:** TSOs (Fingrid, Elering), the gas grid (Gasgrid), and telecom cable operators (Cinia, Elisa).
- **For:** direct financial pain (Estlink 2: €50–60M repair, 6 months out); a civilian buyer with a budget; Fingrid is at the venue.
- **Against:** Windward already sells to TSOs, and the Baltic alone has only a few dozen assets.

**Option 2: coastal authorities** (Border Guard, Navy, VTS, Traficom)
- **For:** they have the mandate to act, the challenge text speaks to them ("support law enforcement"), and the theme is a strong fit.
- **Against:** they already have classified sensors and systems, procurement is long, and the product leans towards security-sensitive (rule 8.8).

**What changes in the prompt for option 2:**
- The user becomes a VTS or Border Guard operator.
- "Protected assets" becomes the whole sea area plus the critical assets.
- The core feature changes from "alert me about my cable" to "prioritise which of today's N risky vessels to check or contact" (insurance, flag, behaviour).
- The evidence pack becomes a "boarding or inquiry brief".

**Option 3: owners of infrastructure on land** (raised by Fingrid's feedback on 27 Nov, see [mentor-notes.md](mentor-notes.md))
- **Idea:** free Sentinel-1 radar shows where people and machines have been active near a power line (digging, logging, new tracks). The product tells the owner which stretch to walk first.
- **For:** it is Fingrid's own local challenge, in their own words; walking is how they already work; free data answers "too expensive".
- **Against:** 10 m pixels see earthworks, not a person; it will not catch sabotage in the act; the radar pipeline is unproven and the backend has not been started.
- **Status:** a clickable mock exists in the console (Sea / Land switch). Line routes are real; the findings are samples. Nothing behind it is built.
- **Could combine with option 1** as one product: "human activity near your assets", real-time at sea (ships), every few days on land (machines).

### A2. Who is the operator, i.e. the person inside the customer? (hypothesis)

- **Daily user:** the security duty officer or the 24/7 grid control room. They get the alert and decide whether to escalate.
- **Buyer:** the head of security, or the owner of the interconnector assets.
- **After an incident:** the asset manager and legal, who use the evidence pack.
- **What the operator actually does:** they can't stop a ship. They escalate to Fintraffic VTS (which can radio the ship) and to the Border Guard.
- **Risk:** maybe nobody watches a map all day, and they only want push alerts plus evidence. In that case the console is a demo and analyst view, and the product is the alert itself.

### B. Stack (tech lead to confirm)

**Frontend (product lead, decided 27 Nov):** React + Vite + TypeScript + MapLibre. Light theme for the projector. OpenFreeMap basemap when online, with a bundled coastline GeoJSON as the offline fallback. The frontend's `src/types.ts` is the **draft** API contract for the tech lead to sign off.

The default in the prompt is a Python/FastAPI backend with a React, Vite and MapLibre frontend, using SQLite. Change it if the tech lead prefers something else.

### C. Product name

"Ankkuri" (Finnish for "anchor") is a working name.
