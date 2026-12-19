---
name: kaoly-lancement
description: "Lance le dépôt de l'équipe Oscar et Amdy au Kaoly Hackathon. Étape 1 (squelette, dépôt public, Vercel en ligne) à 09h10 ; étape 2 (brief et données) avec la transcription du lancement ; étape 3 (fichiers du projet) avec l'idée choisie. Mode « rejoindre » pour Amdy. À appeler seulement à la main."
argument-hint: "1 <nom> <login GitHub d'Amdy> | 2 | 3 | rejoindre"
disable-model-invocation: true
---

# Lancement du dépôt (19.12.2026), en trois étapes

Argument : `$ARGUMENTS`. Il commence par l'étape (1, 2, 3 ou rejoindre). La suite porte le nom du dépôt, la transcription ou l'idée.
Sans étape donnée, demande laquelle.
Chaque action finit par sa preuve affichée. Une action échoue : arrête-toi et dis-le.
La méthode (brief, idée, design) est dans le skill `kaoly`. Les règles sont dans `AGENTS.md`. Ce skill y renvoie sans les répéter.
Les valeurs entre `<...>` viennent de l'humain. Ne les devine pas.

| Étape | Quand | Session | L'humain envoie | Résultat |
|---|---|---|---|---|
| 1 · Squelette | 09h10, avant le lancement | Oscar | le nom du dépôt, le login GitHub d'Amdy | Dépôt public réglé, squelette en ligne sur Vercel, Tableau |
| rejoindre | Dès l'annonce « Dépôt prêt », au plus tard 10h00 | Amdy | rien | Dépôt installé et testé |
| 2 · Brief | 10h00, à l'ouverture des données | Oscar (décision à deux) | la transcription du lancement, le chemin du dataset | `HACKATHON.md` complété, `docs/DONNEES.md`, carte des process, vague 1 |
| 3 · Projet | Dès l'idée choisie (10h50) | Oscar, même session qu'à l'étape 2 | l'idée, le plus précisément possible, et la transcription de la discussion | Fichiers du projet, README v0, plans de chacun |

Le squelette est neutre : aucun code lié au cas, puisque le cas n'est révélé qu'à 09h30. Le règlement publié n'interdit pas un squelette préparé. Si l'organisation l'interdit au lancement, on attend 10h00 pour pousser.

## Étape 1 · Squelette (Oscar, 09h10, 20 min au plus)

Prérequis, faits la veille : `gh auth status` connecté, Node 22 ou plus, compte Vercel relié à GitHub, clé API du modèle avec limite de dépense, test complet de cette étape sur un dépôt jetable.

À la main d'abord :

```text
cp -R "<chemin du kit>" ~/<dossier de travail>/<nom>
cd ~/<dossier de travail>/<nom>
git init -b main
claude
```

Puis tape `/kaoly-lancement 1 <nom> <login GitHub d'Amdy>`.

1. Vérifie les outils : `git --version` (2.31 ou plus), `node -v` (22 ou plus), `gh auth status`.
2. Crée le squelette neutre : `fiches/squelette.md`, parties 1 à 3.
3. Lance `node scripts/verifier.mjs`. Il doit afficher « OK ».
4. Premier commit et dépôt public : `fiches/github.md`, partie 0. C'est le seul push direct sur `main`.
5. Règle les options de fusion et invite Amdy : `fiches/github.md`, parties 1 et 2.
6. Mets en ligne : `fiches/squelette.md`, partie 4 (Vercel relié au dépôt). L'humain fait les clics dans Vercel, juste après la création du dépôt, avant 09h30. Preuve : l'URL de production affiche la page. Pendant le lancement (09h30 à 10h00), termine seul les étapes 7 à 10 et garde les demandes d'accord pour 10h00.
7. Protège `main` après le 1er passage de la CI : `fiches/github.md`, partie 3. Vérifie : `protected` vrai et `build` exigé.
8. Crée et épingle le Tableau : `fiches/github.md`, partie 4. Son texte du haut est écrit une fois, puis plus personne n'y touche.
9. Remplis la partie 11 d'`AGENTS.md` : dépôt, URL en ligne, n° du Tableau, « Protection de main : vérifiée par Oscar le HHhMM : build exigé ». Ouvre la PR avec `kaoly-push`. Cette 1re PR teste la CI, la fusion automatique, le déploiement Vercel et `node scripts/prod.mjs`.
10. Annonce dans le Tableau : « Dépôt prêt », avec l'URL du dépôt et l'URL en ligne.

## Rejoindre (Amdy, dès « Dépôt prêt »)

À la main d'abord :
1. Accepte l'invitation : `https://github.com/<owner>/<nom>/invitations`.
2. Télécharge le dépôt hors de tout dossier qui contient un CLAUDE.md : `gh repo clone <owner>/<nom> <dossier de ton choix>/<nom>`.
3. Ouvre une session Claude Code dans ce dossier. Tape `/kaoly-lancement rejoindre`.

Puis l'agent :
1. Vérifie les outils : `git --version` (2.31 ou plus), `node -v` (22 ou plus), `gh auth status`.
2. Installe : `npm --prefix frontend install` (PowerShell : `npm.cmd --prefix frontend install`).
3. Crée `frontend/.env.local` depuis `frontend/.env.example`. Les valeurs arrivent en privé (AirDrop ou message direct), jamais par le Tableau.
4. Lis `AGENTS.md` en entier.
5. Teste : `node scripts/verifier.mjs` passe, puis `npm --prefix frontend run dev` affiche la page, puis `node scripts/prod.mjs` affiche OK.
6. Annonce dans le Tableau : « Amdy prêt ».

## Étape 2 · Brief et données (session d'Oscar, 10h00)

L'humain colle la transcription du lancement, ses notes, et donne le chemin du dataset.
1. Demande la réponse de l'organisation à la question 1 de `HACKATHON.md`, partie « Données ». Oui, ou dataset déjà publié par l'organisation dans un dépôt public : copie-le dans `data/`. Non ou inconnu : copie-le dans `.kaoly-tmp/data/` (ignoré par Git), signale-le dans le Tableau, et demande à l'organisation comment l'héberger. Repli : un stockage Vercel Blob (onglet Storage du projet Vercel), lu par l'app côté serveur seulement.
2. Suis la fiche 01 de `kaoly` en entier, sortie comprise : `.claude/skills/kaoly/fiches/01-brief.md`.
3. Lance la carte des données (étape 2) et la vague 1 (étape 6) dans deux sous-agents. Continue pendant ce temps.
4. Ensuite, passe à la fiche 02 avec Amdy. Garde cette session : l'étape 3 s'en sert.

## Étape 3 · Fichiers du projet (session d'Oscar, dès l'idée choisie)

L'humain colle l'idée choisie (fiche 02, étape 6) et la transcription de la discussion.
0. L'idée demande une autre technologie qu'un site Next.js (serveur Python, application mobile) : dis-le tout de suite dans le Tableau. Le squelette s'adapte avant que les plans commencent. Un serveur Python se déploie aussi sur Vercel ou Railway : vérifie-le avant de choisir.
1. Résumé : garde seulement la version finale (phrase du projet, utilisateur, parcours, indispensables, langue de l'interface). Ignore les pistes écartées. Montre le résumé aux deux. N'écris rien avant leur oui.
2. Écris, sur la branche `oscar/lancement-projet` :
   - `PROJET.md` depuis `modeles/PROJET.md`, avec sa partie « Décisions » ;
   - `docs/DEMO.md` depuis `modeles/DEMO.md` : une personne réelle de l'entreprise, sa situation, l'action qui lance la démo, le wow, le cas difficile, la conclusion. Tout le reste passe en « si on a le temps » ;
   - `docs/API.md` v1 depuis `modeles/API.md`, en 20 min au plus ;
   - `docs/ARCHITECTURE.md` depuis `modeles/ARCHITECTURE.md` : les deux schémas Mermaid v1 ;
   - `PLAN.md` depuis `modeles/PLAN.md` : jalons, rôles, reprise, une partie par personne avec les tâches de départ ;
   - `QUESTIONS-JURY.md` depuis `modeles/QUESTIONS-JURY.md` ;
   - `README.md` v0 depuis `modeles/README.md` : nom, phrase, URL en ligne, schémas v1.
3. Ouvre la PR avec `kaoly-push`. Annonce-la dans le Tableau.
4. En parallèle, la session d'Amdy suit la fiche 03 de `kaoly`, étapes 1 et 2 (`DESIGN.md`), et ouvre sa PR.
5. Cette étape écrit dans toutes les zones : c'est l'exception du lancement. Chaque propriétaire relit son fichier en 10 min et corrige par sa propre PR.
6. Plans de chacun : chacun complète sa partie de `PLAN.md` avec son agent, par une PR. Le script de démo les guide.
7. Quand les deux plans sont fusionnés : relis-les et signale dans le Tableau les blocages oubliés (« A04 attend une route que personne n'a prévue »).
8. Annonce dans le Tableau : « Fichiers du projet prêts ». C'est le jalon de 11h15.
