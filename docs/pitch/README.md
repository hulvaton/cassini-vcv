# Pitch deck (WIP)

**Status: Draft, Sun 29 Nov 2026 (updated before the pitch), H.** A snapshot of the live deck (a Claude Slides artifact owned by H) for the team to use as reference.

- [`vcv-pitch-deck-wip.pdf`](vcv-pitch-deck-wip.pdf): the 9 slides. The video slide shows a still.
- [`vcv-pitch-deck.pptx`](vcv-pitch-deck.pptx): PowerPoint with speaker notes and the video embedded on slide 6 (plays on click). Slides are images of the live deck, so their text is not editable.
- [`vcv-pitch-video.mp4`](vcv-pitch-video.mp4): the 43 s video from slide 6 on its own (H.264, no sound).
- [`index.html`](index.html): the same slides as one web page, with the video playing (open it in a browser).
- [`source/`](source/): the slide files (`slides/*.html`, shared styles in `deck.css`, order in `deck.json`) and their pictures and video in `assets/`. Speaker notes are the `<aside>` at the end of each slide.

## Version for the pitch (L, Sun 29 Nov, 13:20)

- `vcv-pitch-deck.pptx` and `vcv-pitch-video.mp4` now carry the 51 s video: the Plan and Fly parts slowed 1.3x, a fixed-wing drone picture following the route in the Fly part with "100 m", and "VCV visual navigation" in the Fly subtitle. The video is set to start by itself on slide 6 (not yet checked in PowerPoint).
- `vcv-pitch-deck-backup-no-video.pptx` / `.pdf`: the same deck with four stills in place of the video.
- The PDF `vcv-pitch-deck-wip.pdf` and the slide sources below are H's earlier snapshot, with the 43 s video's still.

## The video (slide 6)

`source/assets/vcv-plan-fly-report.mp4`, 43 s, no sound. Lauri's Plan and Patrol video at 0.6× speed in the deck's colours and fonts, with the Fly part cut in between:

- Plan: real Copernicus data; the picture verdict is an AI model's, not yet checked by a person.
- Fly: a simulated flight on real Copernicus data (ALAN experiment E52), no GNSS.
- Patrol: the team's real test flight, 28 Nov 2026. The comparison flagged the red cloth and the person; the backpack was spotted on review.

## Figures and their sources

- Slide 2: 14,500 km of transmission line (Finland's transmission grid operator); ~200,000 km of overhead line in total is our estimate from Energy Authority network data, about half of the 400,000 km network (Finnish Energy).
- Slide 8: our cost per km flown is our own estimate ([`docs/costs.md`](../costs.md)); foot and helicopter costs are industry estimates for corridor inspection (Rigzone), given there in USD and rounded to euros.

## Where the content comes from

- Plan numbers: Lauri's Copernicus scan (`analysis/`), *Real*.
- Costs: [`docs/costs.md`](../costs.md), *Draft*.
- Stakes and rail examples: public news sources, named on each slide.
- Logos are their owners' trademarks, shown to say where the team has worked and studied.
