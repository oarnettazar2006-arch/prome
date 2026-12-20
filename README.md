# Prome

**Prome listens to every service call, prepares the technician, and learns from every repair.** No going back.

| | |
|---|---|
| **Team** | Prome |
| **Builders** | Oscar Arnett-Azar ([oarnettazar2006-arch](https://github.com/oarnettazar2006-arch)) and Amdy Bouviala ([aamdyy](https://github.com/aamdyy)) |
| **Live app** | **https://prome-plum.vercel.app** |
| **Demo** | [Three screens of the live app](docs/captures/README.md) · [Slides (PDF)](deck/deck-prome-en.pdf) |
| **AI orchestration chart** | [Just below](#how-we-built-it-with-ai) |

[![Prome's call screen on a laptop: the job sheet is filled in and three technicians are compared. On a phone, the question to ask a customer who forgot the city.](docs/captures/1-call.jpg)](https://prome-plum.vercel.app/appel)

**No login, no setup.** Try it in 60 seconds, no microphone needed. The site opens in French: press EN at the top to read it in English, with the words below.

1. Open [/appel](https://prome-plum.vercel.app/appel) and click "Play an example call". A crêperie calls, in French. The job sheet, the severity and the comparison of three technicians are computed on the spot, from Brévane's files.
2. Click "Send Charlotte", then "Open Charlotte's page". It is [the technician's day](https://prome-plum.vercel.app/tournee?tech=E073&machine=EQ-242112&date=2026-12-01) on the phone: the visit, the brief, the likely parts, what is in the van, and the dictated report. Computed live.
3. At the bottom of that page, ask Prome how to repair an ice machine that no longer makes ice. The answer is counted on 122 past repairs of the same breakdown, on machines of the same brand.
4. Open [/journal](https://prome-plum.vercel.app/journal): what Prome learned by itself, what it rejected, and the exam behind each verdict.

Built at the Kaoly Hackathon, Paris, 19 December 2026. Brévane is a fictional company.

## How we built it with AI

```mermaid
flowchart TB
  subgraph P1["1 · Understand, from 10:00"]
    direction LR
    D["Brévane's files<br/>20 exports, 15 interviews,<br/>13 memos"] --> A["Analysis agent, Claude Code<br/>what people say against<br/>what the files show"]
    A --> C["Second calculation<br/>done separately,<br/>326 duplicate visits found"]
  end
  subgraph P2["2 · Decide, until 12:03"]
    direction LR
    H["Oscar and Amdy choose<br/>one idea, three users,<br/>one real machine"] --> K["API contract first<br/>so both tracks start<br/>at the same time"]
  end
  subgraph P3["3 · Build, two tracks in parallel"]
    direction LR
    O["Oscar's agents, Claude Code<br/>data and engine<br/>one task, one branch"] <--> B["Shared board<br/>agents post requests,<br/>a person says yes"]
    B <--> M["Amdy's agents, Claude Code<br/>screens and story<br/>one task, one branch"]
  end
  subgraph P4["4 · Prove, before anything is merged"]
    direction LR
    R["Fresh agent, Claude Code<br/>attacks the big parts<br/>it did not write"] --> G["Automatic gate<br/>secrets, lint, 370+ tests,<br/>60-case exam, build"]
    G --> X["One red check<br/>sends the work<br/>back to step 3"]
  end
  subgraph P5["5 · Ship"]
    direction LR
    V["Vercel<br/>main goes online"] --> S["One command<br/>replays the whole demo<br/>on the live app"]
  end
  P1 --> P2 --> P3 --> P4 --> P5
  classDef human fill:#E84524,stroke:#E84524,color:#FFFFFF
  classDef agent fill:#111214,stroke:#111214,color:#FFFFFF
  classDef check fill:#FFFFFF,stroke:#111214,color:#111214
  class H,B human
  class A,O,M,R agent
  class D,C,K,G,X,V,S check
  style P1 fill:#F7F5F0,stroke:#9BA3AA,color:#111214
  style P2 fill:#F7F5F0,stroke:#9BA3AA,color:#111214
  style P3 fill:#F7F5F0,stroke:#9BA3AA,color:#111214
  style P4 fill:#F7F5F0,stroke:#9BA3AA,color:#111214
  style P5 fill:#F7F5F0,stroke:#9BA3AA,color:#111214
```

Orange: a person decides. Black: an AI agent works. White: files, rules and automatic checks.

- **Models and roles.** Claude Code wrote the code and the documents, with Claude Opus 5.5 and Claude Fable 5.2. Inside the product, small models only read: Whisper for the voice, Ministral 3B for the job sheet, both on our own Mac, with Claude as the backup when a key is set, and plain rules as the last resort. The call screen says which one read the call. Severity, parts and technician come from calculations we can explain.
- **Two people, many agents.** Each of us owns separate folders. The API contract was written before the screens, so nobody waited. An agent that needs a change in the other's folders asks on the shared board, and a person says yes.
- **How we catch mistakes.** A model proposes, the code checks: a word nobody said never enters a job sheet. Key figures were calculated twice, separately. Trade beliefs go through the same exam as Prome's own ideas: "one breakdown sets off another at the same customer" was rejected, and the app shows it.

## The problem

More than €800,000 a year leaks out of Brévane, at its own prices, and 73% of it has one cause: going back to a customer (`GET /api/pertes`). That is the size of the problem, not what Prome earns.

Brévane repairs commercial fridges and kitchen equipment in Paris and Lyon. Its memory lives in people's heads: over the last twelve months in Paris, two visits out of three were on a machine that had already been repaired, and more than 9 times out of 10 the technician had never seen it.

One crêperie's ice machine took 13 trips by 11 different technicians, and the same kind of pump was replaced three times in under six months (`data/interventions/interventions_idf.csv`, machine `EQ-242112`).

**What people say, and what their files show**

| Who | What they say (`data/context-en/entretiens/`) | What the files show |
|---|---|---|
| CEO | "I'm sure we bill everything we do." | 472 visits were never invoiced and are now past the six-week limit: €96,310 in one year |
| Scheduler, Paris | "On the first visit we fix 9 breakdowns out of 10." | 68 out of 100 (8,428 of 12,316 breakdown visits) |
| Branch manager, Lyon | "We have half as many return visits as Paris." | As many: 36 for 100 breakdowns in Lyon, 34 in Paris |
| Customer service | "On Mondays between 8 a.m. and 10 a.m., we lose one call out of three." | True: 33% |

**Who it is for:** the person on the phone, the technician in the van, and the CEO. Brévane can neither hire nor fire, and its technicians will not open one more dashboard. So Prome works during the call, on the phone they already have.

## What it does

1. **Call.** A customer talks to a person at Brévane. Prome fills in the job sheet and suggests a severity, with its reasons.
2. **Planning.** Prome suggests three likely parts, where they are, and three technicians. The planner accepts or corrects.
3. **Van.** The technician opens the day on a phone: where to go, what was already replaced, the likely parts, and what Prome believes is in the van. Wrong? They correct it.
4. **After the repair.** One spoken sentence becomes the report. The technician approves it, and the parts used leave the van.
5. **Loop.** Prome turns corrections into lessons, tests each one on past visits, and keeps it only if its suggestions get better.

Around that loop: a junior asks **"how do I repair this?"** and gets the repairs and the words of colleagues. A scheduler asks **"when does Charlotte finish?"** on [/equipe](https://prome-plum.vercel.app/equipe) and gets the planned time, with the visit that proves it. Two people called Charlotte? Prome asks which one.

| The technician's day, `/tournee` | The team, `/equipe` |
|---|---|
| <img src="docs/captures/4-technician-day.jpg" width="250" alt="A phone showing the next visit, the brief about a drain pump replaced three times, and the likely parts."> | <img src="docs/captures/5-team.jpg" width="560" alt="The day of the Paris technicians, slot by slot, with the answer to a question about Charlotte."> |

## How the product works

```mermaid
flowchart TB
  subgraph Q1["1 · During the call"]
    direction LR
    C["Customer<br/>talks to a person<br/>at Brévane"] --> R["The call is read<br/>by AI on our Mac, else Claude,<br/>else plain rules"]
    R --> F["Job sheet<br/>customer, machine,<br/>fault"]
  end
  subgraph Q2["2 · Before the visit"]
    direction LR
    D[("Memory<br/>53,893 visits,<br/>machines, stock")] --> P["Suggestions<br/>severity, likely parts,<br/>technicians"]
    P --> H["Planner<br/>accepts<br/>or corrects"]
  end
  subgraph Q3["3 · After the visit, the loop"]
    direction LR
    B["Technician<br/>reads the brief,<br/>speaks the report"] --> T["Lesson tested<br/>on past visits"]
    T --> L["Kept only<br/>if suggestions<br/>get better"]
  end
  Q1 --> Q2 --> Q3
  Q3 -->|"lesson kept"| Q2
  classDef human fill:#E84524,stroke:#E84524,color:#FFFFFF
  classDef agent fill:#111214,stroke:#111214,color:#FFFFFF
  classDef check fill:#FFFFFF,stroke:#111214,color:#111214
  class C,H,B human
  class R agent
  class F,D,P,T,L check
  style Q1 fill:#F7F5F0,stroke:#9BA3AA,color:#111214
  style Q2 fill:#F7F5F0,stroke:#9BA3AA,color:#111214
  style Q3 fill:#F7F5F0,stroke:#9BA3AA,color:#111214
```

Orange: people. Black: AI models, with plain rules as the last resort. White: files and calculations we can explain.

More diagrams: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). All documents, with a line in English for each: [docs/README.md](docs/README.md).

## Measured results

Every number below is computed from the event dataset, or measured on the running app.

| Metric | Value | How it is measured |
|---|---|---|
| The part that was fitted is one of Prome's three likely parts | **57%** without the lesson Prome found by itself, **71%** with it | Learned on year 1, checked on 3,865 Paris breakdowns of year 2. `GET /api/apprentissage` |
| Field beliefs and ideas put through the same test | 2 kept, 2 rejected, 2 need more cases | Same exam. "Send the technician who knows the machine" did not pass |
| Permanent exam of the AI | 60 of 60 hand-written cases, 0 wrong customer, 0 invented part | `npm run eval`, on every pull request, and live on `GET /api/harness` |
| What leaks out of Brévane in a year, at its own prices | €806,596, of which 73% in return visits | `GET /api/pertes`. The same rule finds the exact amount of 97.5% of 35,002 real invoices |
| First visits that fail for a missing part, Paris | 24.5% | `interventions_idf.csv`, duplicates removed |
| Return visits avoided | about 300 a year, estimated | Simulation: parts chosen on year 1, effect measured on year 2. `GET /api/decisions/direction` |
| Time given back | about 520 hours a year, estimated | 300 return visits of 104 minutes, the average of 4,201 past ones |
| From the end of the call to the job sheet | about 3 seconds | 3 real calls, models running on our Mac |
| AI cost per call | no API cost on the Mac, about $0.005 with the Claude fallback | Measured on a real call |

## Deployable on Monday

1. **What we connect, read-only:** call log, visits of both branches, machines, stock and planning. Today Prome reads exported files. Live connections have one entry point in the code, `frontend/lib/data/sources.ts`, and are quoted separately.
2. **Who decides:** a person, every time. The planner accepts the severity, the parts and the technician. The technician validates the report. Management buys the parts.
3. **What works for another field service company:** listening, the job sheet, the search for similar cases and the learning loop. Specific to Brévane: its parts, its brands and its two file formats.

**The offer:** a four-week trial on 10 vans for €1,000, set-up included, parts not included. Then €20 per van and per month, stop at the end of any month. 62 extra visits a year would pay for it, at €171 for Brévane's cheapest visit in Paris. See the [one-page quote](docs/devis-prome-en.pdf).

## Where this goes

Brévane's knowledge leaves with each technician: ten left in two years. Prome turns every call, every visit and every correction into a memory that the next person uses. That memory is the company, not a tool beside it.

- **Next:** Teams, Outlook and the live planning, read-only. A report approved in the van then updates the stock and the planning.
- **New revenue:** 191 customers whose contract lapsed still call. The engine recognises them during the call, with their former plan and price (`contratEchu` in `POST /api/appels`). A person decides to offer it again.
- **Later:** smart glasses that film the repair, so a senior's gesture is kept for the juniors.

## Architecture and code map

| Folder | What it holds |
|---|---|
| `frontend/app/` | The screens and the server routes (Next.js 16, Tailwind 4, shadcn/ui, on Vercel) |
| `frontend/lib/engine/` | Every decision: reading the call, customer, severity, parts, technician, brief, report, learning loop |
| `frontend/lib/harness/` | What surrounds the model: tools, rights, controls, and the permanent exam |
| `frontend/lib/client/` | Microphone, fallback and sending, in the browser |
| `mac/` | The local service that runs the models. It knows no business rule |
| `data/` | The official event dataset, unchanged |

Two rules hold everywhere. A date is a wall: a suggestion never reads a visit from that day or later. Nobody is scored: technicians are only compared by group.

Start with [docs/CODE.md](docs/CODE.md) to find where each decision is taken, and [docs/API.md](docs/API.md) for the routes. `npm --prefix frontend run scene -- --url https://prome-plum.vercel.app` plays the whole demo against the live app and checks each answer.

## Security

- **Keys stay on the server.** A pull request that contains a key pattern fails its check.
- **A call is data, never an order.** The model gets it between markers and must answer in a closed format. The code then compares that answer with the words of the call. An order slipped into a call or a dictation is ignored, and we test it.
- **22 actions are listed, each with its right.** Prome does 9 alone, 10 need a person, and 3 never happen: scoring a person, changing the history, writing in a company tool. A test fails if a route does not ask for its right.
- **Abuse is bounded.** Every route that accepts data has a rate limit, and calls and reports have a maximum size. The paid model has 8 seconds to answer and a daily spending cap.
- **Limits we know.** There is no login, as the event requires: rights say who decides, they do not prove who is at the keyboard. Without the Mac, the browser turns speech into text, and Chrome uses Google's servers for that.

## Real or simulated

| Element | Real | Simulated, and said so |
|---|---|---|
| Brévane's data | The official event dataset | The company is fictional |
| The call | Played live, transcribed live | The dataset has no audio |
| Job sheet, severity, parts and technicians | Computed every time | |
| The technician's day, `/tournee` | Planning, brief, likely parts, van and report are computed live, for every technician | The report, the photos and the corrections of the van stay on the phone: nothing is written in a company tool. The portraits are made by AI |
| The [first version of that screen](https://prome-plum.vercel.app/technicien?machine=EQ-242112&date=2026-12-01) | | A saved copy of the engine's answers for one machine, with an AI-made photo and a played dictation. It is labelled as simulated |
| The team, `/equipe` | Every visit and every answer comes from the planning file | Prome gives the planned time. It does not know yet whether somebody is late, and says so. Sending a question to a phone is planned, with Teams |
| Who reads the call | The call screen always says it: our Mac, Claude, or plain rules. With the Mac off and no key, plain rules do the work | |
| Management's screen | Losses and learning are computed live. The engine computes the decision on `/api/decisions/direction` | The decision on screen is a saved copy of that answer, labelled as such. Its effect is a simulation on the past |
| Improvement over time | Measured on 24 months of Paris visits | |

## Team and credits

**Team:** Oscar Arnett-Azar (engine, deck) and Amdy Bouviala (interface, design, story). How we worked with AI is described [above](#how-we-built-it-with-ai).

**AI in the product:** Whisper large-v3-turbo, Ministral 3 3B and bge-m3, with Ollama and ChromaDB, on our Mac. Claude Opus 5.5 is the online fallback when a key is set. After that, plain rules.

**Prepared before the event:** only the working rules of our agents (`AGENTS.md`, `.claude/`, part of `scripts/`), from a kit by Josué Bonvin. The slide deck reuses the animation engine of Oscar's own deck template. All product code was written on the day.

**Credits:** dataset from [Kaoly Hackathon 2026](https://github.com/abhinxx/kaoly-hackathon-2026), 100% synthetic. Fonts: Barlow Condensed, Inter and JetBrains Mono, SIL Open Font License. Deck animations: GSAP. Portraits and example photos in the app are generated by AI and labelled as such: they show no real person.
