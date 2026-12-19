# Prome

Prome listens to every service call, prepares the technician, and learns from every repair.

> **Status: work in progress (19 December 2026).** This page describes the target. Links and measured results are added as each part goes live.

**Live app:** https://prome-plum.vercel.app · **Demo:** coming · **Team:** Oscar Arnett-Azar and Amdy Bouviala

Built at the Kaoly Hackathon, Paris, 19 December 2026.

## The problem

Brévane repairs commercial fridges and kitchen equipment in Paris and Lyon. Its memory lives in people's heads: over the last twelve months in Paris, two visits out of three were on a machine that had already been repaired, and more than 9 times out of 10 the technician had never seen it.

One crêperie's ice machine took 13 trips by 11 different technicians, and the same kind of pump was replaced three times in under six months (`data/interventions/interventions_idf.csv`, machine `EQ-242112`).

## What it does

1. **Call.** A customer talks to a person at Brévane. Prome fills in the job sheet and suggests a severity, with its reasons.
2. **Planning.** Prome suggests three parts to check, where they are, and a technician. The planner accepts or corrects.
3. **Van.** The technician listens to a short brief in French: who came before, why, and what was replaced.
4. **After the repair.** One spoken sentence becomes the report.
5. **Loop.** Prome turns corrections into lessons, tests each one on past visits, and keeps it only if its suggestions get better.

## Measured so far

| Metric | Value | How it is measured |
|---|---|---|
| The part that was fitted is in Prome's three suggestions | 57% without the lesson Prome found by itself, 71% with it | Learned on year 1, checked on 3,865 Paris breakdowns of year 2 (`GET /api/apprentissage`) |
| First visits that fail for a missing part, Paris | 24.5% | `interventions_idf.csv`, duplicates removed |

## AI workflow (target)

```mermaid
flowchart LR
  C["Phone call<br/>customer voice"] --> R{"Is the Mac<br/>online?"}
  R -->|yes| M["Mac engine<br/>local models"]
  R -->|no| K["Online fallback<br/>Claude, then plain rules"]
  M --> F["Job sheet<br/>customer, machine, fault"]
  K --> F
  F --> P["Suggestions<br/>severity, parts, technician"]
  D[("Memory<br/>53,893 visits, machines, stock")] --> P
  P --> H["Planner<br/>accepts or corrects"]
  H --> B["Technician brief<br/>then spoken report"]
  B --> T["Lesson tested<br/>on past visits"]
  T -->|better| D
```

More diagrams: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Repository

- `frontend/`: the Next.js app, screens and server routes.
- `data/`: the official event dataset, unchanged. Map: [docs/DONNEES.md](docs/DONNEES.md).
- `docs/`: API contract, architecture, demo script.
- `PLAN.md`: who does what.

## Use of AI and credits

- Built with Claude Code. The people choose the idea, the priorities and the design; agents write code and documents through reviewed pull requests.
- Dataset: [Kaoly Hackathon 2026](https://github.com/abhinxx/kaoly-hackathon-2026), 100% synthetic.
- The working rules for our agents (`AGENTS.md`, `.claude/`, part of `scripts/`) were prepared before the event, from a kit by Josué Bonvin. All product code is written on the day.
- Fonts: Inter and JetBrains Mono, SIL Open Font License.
