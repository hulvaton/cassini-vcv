# Design

The visual rules of the Ankkuri console, recorded from what is built in `frontend/`. Product facts live in `PRODUCT.md`.

## The idea

The console reads like an official **notice to mariners** with a paper chart attached. The warning sentence is the product. The chart is its annex.

It deliberately avoids two looks: the dark, glowing security dashboard, and the light dashboard built from rounded cards.

## Why light

The first audience watches a projector in a lit hall. The daily user sits in a lit office. A white page with black ink keeps its contrast in both.

## Colour

| Token | Value | Used for |
|---|---|---|
| `--paper` | `#ffffff` | Every panel |
| `--paper-2` | `#f1f3f4` | Hover, selected rows, the backdrop of the evidence page |
| `--ink` | `#111417` | Text, rules, solid buttons, selected controls |
| `--ink-2`, `--ink-3` | `#3f464d`, `#636b73` | Secondary text, fine print |
| `--rule-soft` | `#c8cdd2` | Light rules inside tables and lists |
| `--magenta` | `#a61f71` (text), `#b5237c` (chart lines) | Charted assets only: cables, pipelines, corridors, "approximate route" |
| `--amber` | `#f2b430` | Warning level, elevated risk |
| `--red` | `#c4161c` | Critical level, high risk, a faulted asset |
| Chart sea / land | `#e9f1f5` / `#f1e4b4` | The map |

Rules:

- Amber and red appear **only** as warning levels or risk levels. Nothing decorative is ever amber or red.
- Magenta appears **only** on things drawn on the chart, as on real nautical charts.
- A level is never shown by colour alone. It always carries its word (Watch, Warning, Critical).
- Selection is ink, never a colour.

## Type

- **Atkinson Hyperlegible Next** for everything a person reads. Chosen for legibility at the back of a room.
- **Atkinson Hyperlegible Mono** only for numbers, times, positions, notice numbers and level words.
- Both are bundled through `@fontsource-variable`, so they work offline.
- The root size scales gently with the screen: `clamp(15px, 0.9vw, 18px)`. Everything else is in `rem`.
- Chart labels use Noto Sans, served from `public/fonts`. Sea names are italic and letter-spaced, as on charts. Land names are upright.

## Shape

- Square corners everywhere. No shadows. No gradients.
- Structure comes from ink rules: 1px inside panels, 1.5px for panel heads and boxes, a **4px double rule** under the masthead, above the replay bar and under the evidence page's title.
- No cards. Lists are ruled rows.

## Components

- **Notice** (a warning in the feed): a mono header strip with number, level and time, then subject, sentence and action. The strip is plain for Watch, amber for Warning, red for Critical, ink for a cable fault.
- **Segmented control**: joined square buttons; the pressed one is solid ink.
- **Buttons**: outlined (`.btn`) or solid ink (`.btn--solid`). One solid button per panel at most.
- **Stamp**: a mono label in a 1.5px box. It marks anything synthetic: "Reconstructed scenario", "Scenario vessel. Not a real ship."
- **Risk block**: one large mono number, the level word, then a table of factors with points.
- **Timeline**: a ruled bar with minute ticks, a solid ink fill, and flags on poles for each event. Flags fill with their level colour once passed.
- **Focus**: a 3px magenta outline, offset 2px.

## Chart symbols

- Power and telecom cables: magenta wavy lines. Gas pipeline: magenta dashes. Corridors: a faint magenta band with a dashed edge.
- Vessels: arrowheads pointing along their heading; dots when stopped. White with a grey outline for low risk, amber for elevated, red for high. Background traffic in replay is dimmed.
- Radar detections: small grey diamonds when they match an AIS position; a bold black diamond labelled "No AIS match" when they don't.
- A faulted asset: a red dashed line over the cable, with a red cross at the fault point.
- Power lines on land: a magenta line with small pylon circles. Roads: thin lines a shade darker than the land.
- Land findings: numbered squares. Amber for "walk first", white for the rest. The stretch to walk is a thick amber line with an ink edge. Nothing on land is red, because a finding is days old, not an emergency.

## Motion

- One authored moment: a new notice unrolls from the top of the feed in 420 ms.
- Camera moves on the chart take 700–900 ms.
- Everything else changes instantly. `prefers-reduced-motion` turns the notice animation off.

## Words

- All interface text lives in `frontend/src/copy.ts`.
- Sentence case. Plain words. One sentence per warning, written so it can be read aloud.
- Every synthetic or approximate thing says so next to itself.

## Not designed yet

- A phone layout. Below 1100px the panels simply stack.
- Dark mode. Not planned.
