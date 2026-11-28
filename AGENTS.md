# cassini-vcv: notes for coding agents

Team Vice City Vibers, CASSINI Hackathon, 27–29 Nov 2026. Read `README.md` and `docs/tech-handover.md` for the product. This file covers only what an agent can break without noticing.

## Who owns what

| Path | Owner | Rule |
|---|---|---|
| `frontend/src/`, `DESIGN.md`, `PRODUCT.md` | Product side (console UI) | Free to redesign |
| `analysis/` | Tech lead | Ask before changing scripts or results |
| `frontend/public/mock/land.json`, `frontend/public/evidence/` | **Generated** by `analysis/to_console.py` | Change the generator, never the file |
| `frontend/public/mock/mission.json` | **Generated** in `alan-vcv` (`experiments/e51_patrol_mission.py`) | Same |

## Generated data: the easy way to lose a night's work

- `land.json` holds real satellite findings since 28 Nov. **`frontend/scripts/build-land-mock.mjs` overwrites it with sample findings.** Run that script only to refresh line routes, and then re-run `analysis/to_console.py out/network` straight after. If `analysis/out/` is missing, ask the tech lead instead.
- `analysis/out/` and `analysis/cache/` are not in git. Rebuilding them is about 90 minutes of downloads. The numbers behind the pitch are the tracked copies in `analysis/results/`: leave them as they are.
- `analysis/verdicts.py` is a labelled set made once from the pictures. No script regenerates it.
- Finding ids (`s2-osm-<line>-<metres>`) join `land.json`, `verdicts.py`, `results/` and the picture file names. Keep them unchanged.

## The contract between analysis and console

The UI can change freely as long as it still reads these:

- `land.json`: top-level `mock`, `note`, `scan`, `bounds`, `lines`, `findings`. Per finding the console's existing fields plus optional `confidence` and `evidence {image, before, after, radar, radarFrom, radarTo}`, typed in `frontend/src/types.ts` (`LandFinding`).
- `evidence.image` and `evidence.radar` are paths under `frontend/public/`.
- A finding with `missionId` is the one the simulated patrol flies.
- `analysis/results/plans/*.stretch.json` gives any finding's stretch in `mission.json`'s `stretch` shape.

Need a new field? Add it in `analysis/to_console.py` and `types.ts` together.

## Words that must survive a redesign

The jury and Fingrid will read the screen. Keep these visible wherever the data they describe is shown:

- `land.note`: it says the picture verdicts came from an AI model and that no human has checked them.
- The "simulated" labels on the mission, and the data credits in the attribution line.

Remove one only when what it says has stopped being true.

## Git

- Work on a branch and add commits. History on `main` and on pushed branches stays as it is: merge, and leave rebase, amend, squash and force-push alone.
- Stage files by name. `git add -A` picks up `analysis/out/` neighbours, `.vercel/` and local settings.
- Out of git, always: `.env`, AWS profile names and account ids, business documents, partner or customer names, real operational routes. Line routes come from OpenStreetMap only.
- `alan-vcv`'s first commit is the pre-existing work disclosed to the jury. It is never rewritten.

## Deploy

The console is on Vercel (`cassini-vcv-console`, root directory `frontend`). Check with the team before deploying to production or changing the project's settings: the link is with the mentors.

## Before you say done

```bash
cd frontend && npx tsc --noEmit && npm run build
```

```bash
cd analysis && .venv/bin/python flightplan.py --selfcheck
```

Then open the Plan view and confirm a finding still shows its pictures and its radar timeline.
