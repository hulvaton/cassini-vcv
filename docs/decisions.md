# Decisions

> **Everything here is a working assumption until mentors validate it.** Update this file after each mentor chat.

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

### B. Stack (tech lead to confirm)

The default in the prompt is a Python/FastAPI backend with a React, Vite and MapLibre frontend, using SQLite. Change it if the tech lead prefers something else.

### C. Product name

"Ankkuri" (Finnish for "anchor") is a working name.
