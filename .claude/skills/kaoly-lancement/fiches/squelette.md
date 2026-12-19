# Squelette neutre et mise en ligne (étape 1)

Le squelette ne contient rien du cas : il naît avant la révélation du brief.
Versions figées le 18.12.2026. Ne prends jamais `latest` le jour J.
- `create-next-app@16.5.3` : testé le 18.12 (lint et build OK, Next.js 16.5.3, React 19.3, Tailwind 4.3).
- `shadcn@4.24.1` : à tester la veille sur le Mac (non testé depuis le bac à sable). Si l'init échoue : `shadcn@4.23.0`.
- `vercel@69.5.0` : seulement pour le repli de la partie 4.
- `prettier@3.10.3`.

## Partie 1 · Next.js

```text
npx create-next-app@16.5.3 frontend --ts --tailwind --eslint --app --use-npm --disable-git --yes
```

- `create-next-app` écrit `frontend/AGENTS.md` avec un bloc Next.js que `next dev` réécrit tout seul. Ne le supprime pas. Ajoute nos règles **sous** ce bloc : le contenu de `modeles/frontend-AGENTS.md`.
- Écris `frontend/CLAUDE.md` avec la seule ligne `@AGENTS.md`.
- Polices : le squelette charge Geist et Geist Mono par `next/font/google`. Le build a besoin d'Internet : normal en local et sur Vercel.

## Partie 2 · shadcn/ui

Exception à la règle « pas de `cd` » : shadcn travaille dans le dossier courant. Cette étape de lancement tourne une seule fois.

```text
cd frontend
npx shadcn@4.24.1 init -d
npx shadcn@4.24.1 add button input card badge table textarea -y
cd ..
```

Preuve : `frontend/lib/utils.ts` exporte `cn`, construit avec `clsx` et `tailwind-merge`, et `frontend/components/ui/` contient les composants.

## Partie 3 · Pièces neutres du squelette

1. Page d'accueil neutre : « Kaoly Hackathon · Oscar et Amdy » et l'heure du build. Rien d'autre.
2. Route de santé `frontend/app/api/health/route.ts`, testée le 18.12 :

```ts
import { connection } from "next/server";

export async function GET() {
  await connection();
  return Response.json({ ok: true, commit: process.env.VERCEL_GIT_COMMIT_SHA ?? "local" });
}
```

   `scripts/prod.mjs` s'en sert pour savoir quelle version tourne en ligne.
   Next.js 16.5 active `cacheComponents` : `export const dynamic` casse le build. Pour qu'une route tourne à chaque requête : `await connection()`. `export const maxDuration = 300` reste permis.
3. Formatage : `npm --prefix frontend install -D prettier@3.10.3`.
4. Pas de mode sombre : retire le bloc `@media (prefers-color-scheme: dark)` de `frontend/app/globals.css`.
5. CI : copie `.claude/skills/kaoly-lancement/modeles/ci.yml` vers `.github/workflows/ci.yml`.
6. Variables : copie `.claude/skills/kaoly-lancement/modeles/env.example` vers `frontend/.env.example`, puis vers `frontend/.env.local` (pour que `.worktreeinclude` le copie dans chaque worktree). L'humain remplit `frontend/.env.local` lui-même.
7. Dossiers vides utiles : `data/` et `docs/`, chacun avec un `.gitkeep`.
8. `node scripts/verifier.mjs` (lint, puis build). Il doit afficher « OK ».

## Partie 4 · Vercel : en ligne avant 09h30, puis à chaque fusion

Vercel Hobby relié au dépôt public : chaque fusion sur `main` part en production, chaque PR a une préversion.
L'humain fait ces clics. L'agent attend et vérifie.
1. https://vercel.com/new, « Import Git Repository », le dépôt du jour. S'il n'apparaît pas : « Adjust GitHub App Permissions » et ajoute-le.
2. **Root Directory : `frontend`.** Sans ce réglage, le build échoue.
3. Environment Variables : chaque nom de `frontend/.env.example` qui a une valeur, pour Production et Preview. L'humain entre les valeurs. Jamais `NEXT_PUBLIC_USE_MOCKS=1` en production.
4. Deploy. Note l'URL de production (`https://<projet>.vercel.app`) dans `AGENTS.md`, partie 11, ligne « En ligne ».
5. Preuve : `node scripts/prod.mjs` affiche OK.

Ensuite :
- Une nouvelle variable : Vercel, Settings, Environment Variables, puis Redeploy de la dernière production.
- Retour arrière : Vercel, Deployments, version précédente, Instant Rollback.
- Fonctions : 300 s au plus sur Hobby. Routes d'agent : `export const maxDuration = 300`.
- Repli si Vercel bloque un déploiement venu d'un commit d'Amdy : Oscar, une fois, `npx vercel@69.5.0 link --cwd frontend` ; puis, depuis `main` à jour, `npx vercel@69.5.0 deploy --prod --cwd frontend`. Dans ce cas, `/api/health` renvoie `local` comme commit : lance `node scripts/prod.mjs` sans `--commit`.

## Partie 5 · Client de l'API et fausses données (tâches O01 et A02, après l'étape 3)

- `frontend/lib/api/` (zone Moteur) : une fonction par route de `docs/API.md`.
- `frontend/lib/mocks/<route>.json` (zone Interface) : données de démo au format de `docs/API.md`, tirées du vrai dataset.
- Si `NEXT_PUBLIC_USE_MOCKS=1` : la fonction renvoie les mocks. L'interface avance ainsi sans attendre le moteur. En production, toujours les vraies routes.
