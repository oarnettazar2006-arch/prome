# Prome, the app

One Next.js app: the screens, the server routes, and the engine behind them.

| Folder | What it does |
|---|---|
| `app/` | Screens. `app/api/` holds the server routes: they check the input, call the engine, and format the answer. |
| `components/` | Interface components. |
| `lib/data/` | Reads Brévane's files. `prepare.mjs` turns `../data` (47 MB, two sites, two formats) into small files in `generated/`. |
| `lib/engine/` | The decisions: probable parts, technician, spoken brief, president's decision. Plain, explainable computation. Each file has its tests next to it. `lib/engine/learning/` is the loop: the exam of a rule, the ideas Prome tries alone, the lessons from human corrections. |
| `lib/api/` | Types shared by the routes and the screens. The contract is in [`../docs/API.md`](../docs/API.md). |

## Run it

Needs Node.js 22 or newer.

```text
npm ci
npm run dev
```

Then open http://localhost:3000.

## Check it

```text
npm run test:data      # row counts and known cases, against the official files
npm run test:engine    # engine rules, and accuracy measured on visits it has never seen
npm run lint
npm run build
```

The CI runs all four on every pull request.

`npm run data` rebuilds `lib/data/generated/` from the official dataset.
