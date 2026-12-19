# <Product name>

<One sentence, 15 words max: what it does for whom.>

**Live demo:** <https://<project>.vercel.app> · **Video (90 s):** <link> · **Code map:** [docs/CODE.md](docs/CODE.md)

Built in 7 hours at the Kaoly Hackathon (Paris, 19 December 2026) by Oscar Arnett-Azar and <Amdy's full name>.

## The problem

<3 sentences. Who at the company, what slows them down, how often. One number from the event dataset, with its source file.>

## What it does

<2 or 3 sentences. The core flow, then the wow moment.>

**Try it in 3 clicks** on the event dataset:
1. <click>
2. <click>
3. <click: the wow>

## Measured results (on the event dataset)

| Metric | Value | How it is measured |
|---|---|---|
| Cases processed | | Counted by the app on the event dataset |
| Handled without a human | | Counted by the app |
| Cost per case | | Tokens reported by the model API, at list price |
| Hours saved per month | | <formula, with each term's source or "assumption"> |

## AI workflow

```mermaid
flowchart LR
  D["Event dataset<br/>files and tables"] --> I["Ingestion<br/>typed records"]
  I --> M[("Company memory<br/>each record linked to its source")]
  M --> A["Agent<br/>Claude model, structured output"]
  A --> G{"Above the<br/>approval threshold?"}
  G -->|yes| H["Human approval"]
  G -->|no| X["Action"]
  H --> X
  X --> L[("Action log<br/>with sources")]
  L --> U["Impact view<br/>hours and euros"]
```

## How we built it

```mermaid
flowchart TB
  B["Brief and dataset<br/>10:00"] --> R["Research sub-agents<br/>data profile, company, judges"]
  R --> P["Process map<br/>ranked by hours per month"]
  P --> C["Idea scored<br/>against the 100-point grid"]
  C --> K["API contract<br/>docs/API.md"]
  K --> O["Oscar: engine<br/>Claude Code sessions in worktrees"]
  K --> N["Amdy: interface<br/>Claude Code sessions in worktrees"]
  O --> Q["Pull requests<br/>CI: secret scan, lint, build"]
  N --> Q
  Q --> V["Vercel<br/>preview per PR, production on merge"]
  T["Pinned GitHub issue<br/>message board for agents"] -.-> O
  T -.-> N
```

## Architecture

- `frontend/app/`: screens (Next.js 16, Tailwind 4, shadcn/ui).
- `frontend/app/api/`: server routes; the only place that calls the model.
- `frontend/lib/`: data loading, agent logic, validation.
- `data/`: the event dataset.
- Full map: [docs/CODE.md](docs/CODE.md).

## Security

- <Only what is really in the code. Example lines below; delete any that are not true.>
- Model API key stays on the server; nothing secret ships to the browser.
- Dataset content and user input are treated as data, never as instructions; outputs are schema-validated.
- Actions above a threshold need human approval; every action is logged with its source.
- Rate limit, input size and output token caps on every route that calls a model; spend cap on the key.

## Real or simulated

| Part | Real | Simulated and labelled |
|---|---|---|

## Deployable on Monday

- Connects to: <the company's tools, read-only>.
- Human approval: <threshold, who approves>.
- Reusable by Kaoly at another SMB: <component> · specific to this company: <configuration>.

## Team and use of AI

- Oscar Arnett-Azar: <role>. <Amdy's full name>: <role>.
- Built with Claude Code: parallel agent sessions in git worktrees, coordinated through a pinned GitHub issue. Every merge went through CI and was deployed to Vercel.
