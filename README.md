# cassini-vcv: Team VCV (Vice City Vibers)

Our entry to the **12th CASSINI Hackathon, "EU Space for Peace and Resilience"**, Espoo hub, 27–29 Nov 2026.

**One line:** autonomous drone patrols along power lines. Copernicus Sentinel-1 and -2 pick the stretch to fly, Galileo (HAS and OSNMA) flies it, and ALAN, the product lead's drone navigation code, keeps it flying when Galileo is jammed. Case example: Fingrid. The pitch argues how it scales across Europe.

> **Pivoted on Fri 27 Nov evening** from shadow-fleet early warning at sea. See [docs/decisions.md](docs/decisions.md). Some files still describe the earlier direction and say so at the top.
>
> **Everything in this repo is subject to change until the mentors and Fingrid validate it.**

## Start here (new teammate, 15 min)

1. **Tech lead:** read [docs/tech-handover.md](docs/tech-handover.md). It has the plan, the open decisions and your first morning.
2. What the mentors and Fingrid told us: [docs/mentor-notes.md](docs/mentor-notes.md).
3. The hackathon rules, judging and past winners: [docs/research-brief.md](docs/research-brief.md) (its domain sections are about the earlier direction).
4. The navigation code lives in a second private repo, [`hulvaton/alan-vcv`](https://github.com/hulvaton/alan-vcv). Read its README first.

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
| Product lead | Product plan, console UI, demo script, live demo in the pitch |
| Tech lead (AI/ML) | Navigation and space-data experiments in `alan-vcv`, the mission replay data, code review |
| Business / gov lead | Fingrid and mentor interviews, business case and scaling across Europe, regulation, 2-pager, submission form |

## Repo layout

```
frontend/   the operator console; its Land view is the base for the drone patrol views (see frontend/README.md)
docs/       tech handover, decisions, mentor notes, research brief
prompts/    prompts for the coding agent (out of date)
PRODUCT.md  who it's for and what it does (out of date: shadow-fleet direction)
DESIGN.md   how the console looks and why (still applies)
```

Whether we need a backend at all is the tech lead's call. See the handover.
