# Pitch deck (WIP)

**Status: Draft, Sat 28 Nov 2026, 20:50, H.** Work in progress for the team to use as reference. The live, editable deck is a Claude Slides artifact owned by H; this folder is a snapshot of it.

- [`vcv-pitch-deck-wip.pdf`](vcv-pitch-deck-wip.pdf): the 11 slides as presented.
- [`index.html`](index.html): the same slides as one web page (open it in a browser).
- [`source/`](source/): the slide files (`slides/*.html`, shared styles in `deck.css`, order in `deck.json`) and their pictures in `assets/`. Speaker notes are the `<aside>` at the end of each slide.

## Still open

- **Slide 7 is a frame for Lauri's video** (Plan, Fly, Report). It replaces three slides that are hidden, not deleted: `plan`, `fly` and `report` in `source/slides/`. The video should keep two labels visible: the satellite verdicts came from an AI model and no person has checked them; the flight is simulated.
- **Placeholders in brackets** still need public sources: km of line (slide 2), cost per km on foot and by helicopter (slides 4 and 10).
- **Slide 10, Next**, is optional: cut it first if the pitch runs long.
- Galileo is future work only (plan, section 2).

## Where the content comes from

- Plan numbers: Lauri's Copernicus scan (`analysis/`), *Real*; the picture verdicts are an AI model's, not checked by a person.
- Test-flight pictures: the team's footage of 28 Nov, *Real* (`frontend/public/footage/`).
- Fly numbers (hidden slide): ALAN experiment E52 in `alan-vcv`, a simulated flight on real Copernicus data.
- Costs: [`docs/costs.md`](../costs.md), *Draft*.
- Stakes and rail examples: public news sources, named on each slide.
- Logos are their owners' trademarks, shown to say where the team has worked and studied.
