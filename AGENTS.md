# Working rules for agents in cassini-vcv

Team VCV, 12th CASSINI Hackathon, Espoo, 27–29 Nov 2026. Three people, each working with a coding agent: **H** (Hulvaton, product lead), **L** (Lauri, tech lead), **M** (Miska, business lead).

## Before every task

1. Read [`docs/plan.md`](docs/plan.md). It is the single source of truth for what we're building, who owns what, and what gets done today. Where any other document disagrees with it, the plan wins. *(Sat 28 Nov morning: H is still drafting the plan and pushes it later today. Until it's here, write your planned next steps in your own message to your person and wait for their OK before building.)*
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
