# cassini-vcv: Team VCV (Vice City Vibers)

Our entry to the **12th CASSINI Hackathon, "EU Space for Peace and Resilience"**, Espoo hub, 27–29 Nov 2026. The product's working name is **Ankkuri**.

> **Pivoted on Fri 27 Nov evening** to autonomous drone patrols along power lines. See [docs/decisions.md](docs/decisions.md). The line below describes the earlier direction.

**One line:** an early-warning and evidence service that tells owners of subsea infrastructure (cables, pipelines) when a risky vessel, such as one from the shadow fleet, behaves dangerously over their assets. It uses live AIS and Copernicus Sentinel-1.

> **Everything in this repo is subject to change until the mentors validate it.** That includes the customer (subsea infrastructure owners or coastal authorities), the features and the name. See [docs/decisions.md](docs/decisions.md).

## Start here (new teammate, 15 min)

1. Read this README.
2. Read [docs/research-brief.md](docs/research-brief.md): the hackathon rules, the competition, and why we're *not* building "an ML shadow-fleet detector".
3. Read [prompts/fable-mvp-prompt.md](prompts/fable-mvp-prompt.md): the build spec we'll give the coding agent. **Tech lead:** check the *Tech* and *Detection logic* sections and change whatever you disagree with.
4. Try the data: [docs/data-sources.md](docs/data-sources.md) has curl commands that work.
5. Before talking to mentors: [docs/mentor-interview-guide.md](docs/mentor-interview-guide.md). What they have told us so far: [docs/mentor-notes.md](docs/mentor-notes.md).
6. **Tech lead:** work through [docs/tech-lead-checklist.md](docs/tech-lead-checklist.md).

## Deadlines (Espoo time)

| When | What |
|---|---|
| Fri evening | Scope locked, data flowing (milestone M1) |
| Sat 14:00 | Checkpoint 2 + mentor assignment: **customer interviews** |
| Sat 16:00 | Pitching workshop |
| **Sat 22:00** | **Feature freeze** |
| Sun 09:00–12:00 | 2-page summary, deck, 2-min backup video |
| **Sun 12:30** | Submit (hard deadline **13:00**) |
| Sun 13:45 | Live pitch (about 3 min) |
| Wed 2 Dec | European Demo Day, online, English (if we win locally) |

## How we're judged

Three criteria, each scored 0–5:

1. **Relevance** of the prototype *and the business idea* to the challenge. This one also breaks ties.
2. **Innovativeness** and value for future customers.
3. **Quality of the team.**

There is no "technical complexity" criterion. The submission contains:

- a summary of at most 2 pages
- team roles
- a video link
- how we use space data
- the APIs we use
- optionally, a GitHub link

## Roles

| Role | Owns |
|---|---|
| Product lead | Coding-agent prompt, demo script, UI, live demo in the pitch |
| Tech lead (AI/ML) | Data pipelines, detectors, Sentinel-1 ship detection, code review |
| Business / gov lead | Mentor interviews, business case, competitor slide, 2-pager, submission form |

## Repo layout

```
frontend/   the operator console (runs on mock and live data, see frontend/README.md)
docs/       research brief, decisions, data sources, interview guide
prompts/    prompts for the coding agent
PRODUCT.md  who it's for and what it does (working assumptions)
DESIGN.md   how the console looks and why
```

The backend (`backend/`, `scripts/`) is still to be built by the tech lead.
