# Working rules for agents in cassini-vcv

Team VCV (Vice City Vibers), 12th CASSINI Hackathon, Espoo, 27–29 Nov 2026. Three people, each working with a coding agent: **H** (Hulvaton, product lead), **L** (Lauri, tech lead), **M** (Miska, business lead).

## Before every task

1. Read [`docs/plan.md`](docs/plan.md). It is the single source of truth for what we're building, who owns what, and what gets done today. Where any other document disagrees with it, the plan wins.
2. Find the task in your person's list in the plan (section 7). If it isn't there, add it first (code, task, by when, status `todo`) and show your person. Build only once your person has confirmed it.
3. Check the task against the other people's lists and the ownership table (section 6). If it touches another owner's files or repeats someone else's task, ask your person to settle it with that owner first.

Done when the task sits in the plan under your person, confirmed, with no overlap.

## While working

- **Everything is a draft.** We are building the pitch and the product at the same time, and the direction moves after each talk with mentors or Fingrid. Build what the current plan item needs; anything beyond it goes into the plan as a proposal first.
- **Label status** in everything you write: code comments that describe behaviour, the console's copy, docs, commit messages. Use the plan's words: *Real*, *Simulated*, *Sample*, *Not built* for what the demo shows; *Agreed*, *Draft*, *Open* for decisions. An unlabelled claim reads as finished and real.
- **Keep the plan current.** Move your task's status as you go (`doing`, `done`, `blocked`). A result that changes the plan goes into the plan as *Draft* or *Open*.
- **Stay in your owner's files** (plan, section 6). Data crosses between owners as files in the format written in `docs/api-contract.md`.
- Short branches, merged into `main` several times a day.

## Hackathon rules

- **Space data first:** Copernicus and Galileo. Any other data source needs the team's agreement, recorded in the plan.
- **AI judgements are labelled** as an AI model's until a person has checked them.
- **Civilian framing:** grid resilience and safety. The hackathon excludes security-sensitive applications from prizes (rule 8.8).
- **Public-safe repo:** EUSPA may publish winning entries. Partner names, business documents and private details stay out of git.
- **ALAN** is the product lead's project from before the weekend. Its hackathon copy is the separate repo `hulvaton/alan-vcv`, whose first commit marks what existed before the weekend. Weekend work goes in later commits.

## Background

- [`docs/decisions.md`](docs/decisions.md): why the direction is what it is.
- [`docs/tech-handover.md`](docs/tech-handover.md): Friday night's handover. Partly superseded by the plan.

## What an agent can break without noticing

Written by L. Read `README.md` and `docs/tech-handover.md` for the product; where they disagree with `docs/plan.md`, the plan wins.

### Who owns what

| Path | Owner | Rule |
|---|---|---|
| `frontend/src/`, `DESIGN.md`, `PRODUCT.md` | Product side (console UI) | Free to redesign |
| `analysis/` | Tech lead | Ask before changing scripts or results |
| `frontend/public/mock/land.json`, `frontend/public/evidence/` | **Generated** by `analysis/to_console.py` | Change the generator, never the file |
| `frontend/public/mock/mission.json` | **Generated** in `alan-vcv` (`experiments/e51_patrol_mission.py`) | Same |

### Generated data: the easy way to lose a night's work

- `land.json` holds real satellite findings since 28 Nov. **`frontend/scripts/build-land-mock.mjs` overwrites it with sample findings.** Run that script only to refresh line routes, and then re-run `analysis/to_console.py out/network` straight after. If `analysis/out/` is missing, ask the tech lead instead.
- `analysis/out/` and `analysis/cache/` are not in git. Rebuilding them is about 90 minutes of downloads. The numbers behind the pitch are the tracked copies in `analysis/results/`: leave them as they are.
- `analysis/verdicts.py` is a labelled set made once from the pictures. No script regenerates it.
- Finding ids (`s2-osm-<line>-<metres>`) join `land.json`, `verdicts.py`, `results/` and the picture file names. Keep them unchanged.

### The contract between analysis and console

The UI can change freely as long as it still reads these:

- `land.json`: top-level `mock`, `note`, `scan`, `bounds`, `lines`, `findings`. Per finding the console's existing fields plus optional `confidence` and `evidence {image, before, after, radar, radarFrom, radarTo}`, typed in `frontend/src/types.ts` (`LandFinding`).
- `evidence.image` and `evidence.radar` are paths under `frontend/public/`.
- A finding with `missionId` is the one the simulated patrol flies.
- `analysis/results/plans/*.stretch.json` gives any finding's stretch in `mission.json`'s `stretch` shape.

Need a new field? Add it in `analysis/to_console.py` and `types.ts` together.

### Words that must survive a redesign

The jury and Fingrid will read the screen. Keep these visible wherever the data they describe is shown:

- `land.note`: it says the picture verdicts came from an AI model and that no human has checked them.
- The "simulated" labels on the mission, and the data credits in the attribution line.

Remove one only when what it says has stopped being true.

### Git

- Work on a branch and add commits. History on `main` and on pushed branches stays as it is: merge, and leave rebase, amend, squash and force-push alone.
- Stage files by name. `git add -A` picks up `analysis/out/` neighbours, `.vercel/` and local settings.
- Out of git, always: `.env`, AWS profile names and account ids, business documents, partner or customer names, real operational routes. Line routes come from OpenStreetMap only.
- `alan-vcv`'s first commit is the pre-existing work disclosed to the jury. It is never rewritten.

### Deploy

The console is on Vercel (`cassini-vcv-console`, root directory `frontend`). Check with the team before deploying to production or changing the project's settings: the link is with the mentors.

### Before you say done

```bash
cd frontend && npx tsc --noEmit && npm run build
```

```bash
cd analysis && .venv/bin/python flightplan.py --selfcheck
```

Then open the Plan view and confirm a finding still shows its pictures and its radar timeline.
