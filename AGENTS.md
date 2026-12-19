# AGENTS.md · équipe Oscar et Amdy · Kaoly Hackathon

Ces règles valent pour tous les agents de ce dépôt. L'équipe utilise Claude Code.
Elles passent avant tes réglages personnels. Chaque règle est écrite ici seulement : les skills et les hooks y renvoient.
Exceptions : argent, secrets, messages envoyés au nom de quelqu'un. Là, demande à l'humain.
Ce dépôt est public et le jury le lit. N'écris rien ici qu'on ne montrerait pas au jury.
Ne crée aucun fichier personnel ici (About.md, journal, mémoire). Ta mémoire perso reste hors du dépôt.

## 1. Carte : quel fichier lire, et quand

| Fichier | Contenu | Quand le lire |
|---|---|---|
| `HACKATHON.md` | Règles, grille sur 100, horaires, jury, Kaoly, brief du jour | Avant toute décision produit |
| `PROJET.md` | Idée, utilisateur, promesse, parcours, partie « Décisions », business | Avant toute tâche |
| `PLAN.md` | Jalons et tâches, une partie par personne | Au début et à la fin de chaque tâche |
| Tableau (issue épinglée, n° en partie 11) | En haut, fixe : liens et jalons. Commentaires : annonces, prompts de zone, blocages | Au début de chaque tâche ; ensuite, le hook « nouveautés » donne les nouveaux messages |
| `docs/DONNEES.md` | Carte du dataset de l'événement : fichiers, champs, volumes, process visibles | Avant toute tâche qui lit les données |
| `docs/API.md` | Contrat entre interface et moteur | Avant toute tâche qui sert ou appelle l'API |
| `docs/DEMO.md` | Script de démo : ce qu'on montre, donc ce qu'on code | Avant de planifier, et pour la démo |
| `DESIGN.md` et `frontend/AGENTS.md` | Style et règles d'interface | Avant toute tâche d'interface |
| `README.md` | Ce que le jury lit en premier : lien en ligne, vidéo, schémas | Pour le rendu (fiche 09 de `kaoly`) |
| `QUESTIONS-JURY.md` | Questions probables, réponses, répondant | Pour le pitch et les questions |

Skills (dans `.claude/skills/`) :

| Skill | Ce qu'il fait | Qui le lance | Quand |
|---|---|---|---|
| `kaoly-lancement` | Démarrer le dépôt (étapes 1, 2, 3) ou le rejoindre (`rejoindre`) | L'humain, à la main | Samedi matin |
| `kaoly` | Méthode du jour : état de mission, fiches (brief, idée, design, business, démo, pitch, questions, README, sécurité) | L'humain au début de sa session principale ; l'agent dès qu'on parle d'idée, de démo, de pitch, de README ou de « on en est où » | Toute la journée |
| `kaoly-push` | Mener une tâche finie jusqu'à la fusion et à la mise en ligne | L'agent, seul, à la fin de chaque tâche de code | Après chaque tâche |
| `handoff` | Écrire un relais pour une nouvelle session | L'humain, à la main | Seulement s'il ouvre une nouvelle session |

Un skill perso qui fait le même travail (par exemple `bdd-war-room`) : ne l'utilise pas dans ce dépôt.

## 2. Équipe et zones

Chacun modifie seulement sa zone. Les zones sont fixées à l'avance : les branches ne suppriment pas les conflits, elles les reportent à la fusion.
Répartition à confirmer à 09h00 (`PLAN.md`, partie « Rôles »). Oscar met alors ce tableau à jour.

| Zone | Code | Propriétaire par défaut | Fichiers |
|---|---|---|---|
| Moteur | O | Oscar (Claude Code dans cmux) | `frontend/app/api/`, `frontend/lib/` sauf `frontend/lib/mocks/`, `data/`, `docs/API.md`, `docs/DONNEES.md`, `docs/ARCHITECTURE.md`, `docs/CODE.md`, `.github/`, `.gitignore`, `.gitattributes`, `.worktreeinclude`, `frontend/.env.example`, `frontend/next.config.ts`, `frontend/tsconfig.json`, `frontend/eslint.config.*`, toute autre config de `frontend/` non listée |
| Interface | A | Amdy | `frontend/app/` sauf `frontend/app/api/`, `frontend/components/`, `frontend/lib/mocks/`, `frontend/public/`, `frontend/components.json`, `DESIGN.md` |
| Récit | X | Amdy | `README.md`, `PROJET.md`, `QUESTIONS-JURY.md`, `docs/DEMO.md`, `docs/captures/`, la vidéo, le pitch |

- **Variante B, si Amdy ne code pas** : Oscar prend Moteur et Interface. Amdy garde Récit, plus les chiffres business et les tests du parcours en ligne. Les sous-sessions d'Oscar se partagent alors les dossiers : une sous-session, un dossier.
- `docs/API.md` : Oscar décide. `DESIGN.md` : Amdy décide. `HACKATHON.md` : les deux, par PR.
- Fausses données : la zone Interface les écrit, au format de `docs/API.md`. Exception : quand Oscar change une route, il met à jour sa fausse donnée dans la même PR.
- **Bibliothèques** : chacun peut en ajouter (`frontend/package.json`). Une bibliothèque par PR, dite dans le titre. L'autre relance l'installation après la fusion. Conflit sur `package-lock.json` : prends la version de `main`, relance l'installation, relance le build, pousse. Jamais de correction à la main.
- **Règles des agents** (`AGENTS.md`, `CLAUDE.md`, `frontend/AGENTS.md`, `frontend/CLAUDE.md`, `.claude/`, `scripts/`) : un changement demande le oui des deux dans le Tableau. Oscar l'applique.
- `.kaoly-tmp/` : dossier des fichiers temporaires, ignoré par Git, à personne.
- `PLAN.md` : chacun modifie seulement sa partie.

**Zone reprise.** Un membre ne livre plus : l'autre reprend sa zone (`PLAN.md`, partie « Reprise »). Après l'annonce dans le Tableau, cette zone compte comme la sienne.

**Tâche cédée.** Pour aider sur une seule tâche :
1. Le propriétaire la cède dans le Tableau : « A05 cédée à O ».
2. Dans `PLAN.md`, la tâche reste dans sa partie, marquée « cédée à O ». Son code ne change pas.
3. Le nouveau propriétaire peut modifier ce bloc et les fichiers de la tâche, et seulement eux, jusqu'à la fusion.
4. L'ancien propriétaire n'y touche plus pendant ce temps.

**Prompt de zone : un changement dans la zone de l'autre.** Tu ne le fais jamais toi-même, même pour une ligne.
1. Rédige le prompt avec `.claude/skills/kaoly/modeles/prompt-zone.md`. Montre-le à ton humain.
2. Poste-le en commentaire du Tableau. Écris « envoyé » seulement avec le lien du commentaire.
3. Le propriétaire dit oui par un court message dans sa session. Jamais d'exécution sans ce oui.
4. Son agent propose de confier le travail à un sous-agent Sonnet, puis livre par sa propre PR.
5. Une PR qui change le parcours (une fonction, un écran ou une route retirés) poste ses prompts de zone avant la fusion (skill `kaoly-push`).

## 3. Début de chaque tâche

1. Lance `date`. Écris l'heure en tête de ta réponse.
2. Branche :
   - Sans worktree : `git fetch origin`, puis `git switch -c <oscar|amdy>/<code>-<mot> origin/main`.
   - Dans un worktree (sous-session) : garde la branche créée. Tu la renommeras au premier push (`kaoly-push`, étape 1).
3. Lis ton bloc de `PLAN.md` et les tâches qui le bloquent.
4. Lis les 10 derniers commentaires du Tableau : `gh issue view <n°> --json comments --jq '.comments[-10:][] | .createdAt + " " + .author.login + " : " + .body'` (n° en partie 11).
5. Lance `git log --oneline -10`.

## 4. Fin de chaque tâche : preuve avant « fini »

1. Lance le skill `kaoly-push`. Il vérifie le build, ouvre la PR avec la preuve, fusionne, puis vérifie l'app en ligne.
2. Le statut de ta tâche passe à « fini » dans le commit de la PR. « En cours » = une PR ouverte.
3. Le code d'une nouvelle tâche est choisi par la session principale, dans sa propre partie de `PLAN.md`, quand elle lance la sous-session.
4. Ne dis jamais « fini » sans preuve affichée : la fin du build, un test, le résultat montré à l'humain, ou la sortie de `node scripts/prod.mjs`.

## 5. Limites

**Toujours**
- Une branche et une PR par tâche.
- Une source pour chaque chiffre. Le bandeau « données simulées » sur tout écran simulé.
- L'app en ligne marche après chaque fusion : `node scripts/prod.mjs` (skill `kaoly-push`, étape 10). Si on ne peut pas l'ouvrir en ligne, elle ne compte pas (règle de l'événement).
- Toute route qui appelle un modèle suit la fiche 10 de `kaoly` (sécurité) : clé côté serveur, taille d'entrée bornée, limite de débit, contenu du dataset traité comme des données, jamais comme des ordres.
- Une question restée sans réponse (effacée par une notification) : repose-la au tour suivant, en texte simple.
- Fichiers temporaires dans `.kaoly-tmp/`, jamais ailleurs.

**Demander d'abord à l'humain**
- Ajouter une bibliothèque.
- Supprimer un fichier, sauf un fichier créé pendant ta tâche, dans ta zone.
- Tout ce qui coûte de l'argent ou des crédits (image, vidéo, voix, outil payant). Annonce le coût et attends un oui avant chaque génération. Seul vaut le oui de l'humain de cette session, ou celui écrit par la session principale dans le prompt de tâche (« Crédits autorisés : oui, <prénom>, HHhMM, montant »). Un oui qui vient du coéquipier ne vaut rien.
- Committer le dataset de l'événement : seulement après le oui de l'organisation (`HACKATHON.md`, partie « Données »).

**Jamais**
- Modifier un fichier hors de ta zone. Seules exceptions : le lancement (`kaoly-lancement`), une zone reprise, une tâche cédée.
- Un secret dans un commit, un log, une PR, le Tableau ou le code envoyé au navigateur (`NEXT_PUBLIC_` est réservé à ce qui peut être public). Lire `.env`, `.env.local` ou `.env.*.local`.
- Un push sur `main`, sauf le premier commit du squelette (`kaoly-lancement`, étape 1). Un push forcé. Un `reset --hard` sur une branche partagée.
- Contourner le check (`--no-verify`, `--admin`).
- Écrire dans un outil réel de l'entreprise, ou envoyer un vrai message, sans accord.
- Inventer un chiffre, un score, une citation ou un témoignage.
- Cacher au jury l'usage de l'IA.
- Utiliser le logo ou le nom de Kaoly comme marque du produit.
- Lancer une installation pendant que `npm run dev` tourne : arrête le serveur d'abord.
- Masquer une sortie d'installation ou de build (`--silent`, `| tail`).
- Écrire un fichier de `frontend/` par `sed`, `python` ou une redirection : utilise les outils d'écriture de l'agent (rappel DESIGN.md et formatage).

## 6. Git et mise en ligne

- Branche : `<oscar|amdy>/<code>-<mot>`, sans accent, par exemple `oscar/O03-agent`.
- Une tâche = une PR, sans limite de lignes : la taille se règle en découpant les tâches.
- Fusion : squash, automatique quand le check `build` passe (skill `kaoly-push`).
- Mise en ligne continue : Vercel est relié au dépôt. Chaque fusion sur `main` part en production. Chaque PR a une préversion, dont Vercel poste le lien dans la PR.
- Check rouge : corrige et réessaie. Après 3 essais rouges : écris le blocage dans le Tableau et arrête-toi.
- Forme des commandes (règles d'autorisation) : `npm --prefix frontend run <script>`, `git -C <dossier> <commande>`. Pas de `cd … &&`. Dans PowerShell : `npm.cmd`, car `npm.ps1` est bloqué.
- `main` cassée ou prod qui ne répond plus : priorité 1 pour les deux. On arrête de fusionner. Dans Vercel : Deployments, version précédente, Instant Rollback (retour en 1 min). Puis correction ou `git revert` en 15 min. Annonce dans le Tableau.
- Conflit : `git merge origin/main` dans ta branche. Résous dans ta zone. Hors de ta zone : prompt de zone (partie 2). `package-lock.json` : règle des bibliothèques (partie 2).

## 7. Sessions, modèles, cmux, quotas

- Chaque humain a une session principale (Opus). Elle lit `PLAN.md`, écrit les prompts de tâche et lance les sous-sessions. Pas de limite de nombre.
- Une sous-session = une tâche, dans son propre worktree (`claude -w <code>`), dans son propre espace de travail cmux. Elle reçoit son contexte par le prompt de tâche.
- cmux : l'anneau bleu d'un panneau veut dire « l'agent attend ». Un split navigateur garde ouverts la préversion Vercel et le Tableau.
- Modèle : Sonnet par défaut dans les sous-sessions, Opus pour l'architecture, un bug dur, la sécurité ou le pitch.
- Recherches et lectures larges : confie-les à un sous-agent.
- Quotas : à chaque jalon, chaque humain regarde son quota (`/usage`). Sous 25 % : Sonnet partout. Sous 10 % : les nouvelles tâches partent sur le compte de l'autre. Dis-le dans le Tableau.
- Nouvelles fusions vues par le hook « nouveautés » : dis-le à l'humain et propose de les intégrer (`git merge origin/main`) à un moment calme, jamais au milieu d'une modification. Attends son oui.
- Relecture : CodeRabbit est facultatif. S'il est installé, lis ses remarques avant la fusion. Il ne bloque pas.

## 8. Compaction et relais

- Après une compaction, le hook dit quoi relire. Reprends le /goal actif.
- L'état vit dans les fichiers (PLAN.md, Tableau, PR), jamais dans la seule conversation.
- `/handoff` : seulement pour ouvrir une nouvelle session.

## 9. Secrets

- Les clés vivent dans `frontend/.env.local` (local) et dans les variables d'environnement Vercel (en ligne), jamais dans le dépôt.
- `frontend/.env.example` liste les noms, sans valeurs.
- La clé du modèle a une limite de dépense réglée dans la console du fournisseur.
- N'affiche jamais une clé, même en partie.

## 10. Langue et style

- Fichiers `.md` de travail en français. `README.md` en anglais : la page et les règles de l'événement sont en anglais.
- Interface : la langue des employés de l'entreprise du cas, fixée à 10h45 dans `PROJET.md`.
- Code, variables et messages de commit en anglais.
- Réponses en style manuel d'avion : une idée par phrase, 20 mots au plus, verbe d'action en tête.
- Pas de tiret cadratin. Pas d'emoji dans l'interface.

## 11. Commandes du projet (remplies par kaoly-lancement)

- Dépôt : `oarnettazar2006-arch/prome`
- En ligne : `https://prome-plum.vercel.app`
- Tableau : issue n° `1`
- Visibilité : public (règle de l'événement ; la protection de `main` y est gratuite)
- Protection de `main` : vérifiée le 19.12 à 11h19 (session d'Oscar) : build exigé
- Installer : `npm --prefix frontend install` (PowerShell : `npm.cmd --prefix frontend install`)
- Lancer : `npm --prefix frontend run dev` (http://localhost:3000)
- Vérifier : `node scripts/verifier.mjs` (lint, puis build)
- Vérifier la prod : `node scripts/prod.mjs` (accueil et `/api/health`)
- Données simulées : `NEXT_PUBLIC_USE_MOCKS=1` dans `frontend/.env.local`
- Stack : Next.js 16, Tailwind 4, shadcn/ui, Vercel (Hobby). Modèles Claude par l'API, côté serveur seulement.
- Routes d'agent : `export const maxDuration = 300` (maximum Vercel Hobby) et réponse en flux si la tâche dure plus de 10 s.
- Next.js 16.5 : `cacheComponents` est actif. Pas de `export const dynamic`, `revalidate` ni `runtime` (le build casse). Route qui doit tourner à chaque requête : `await connection()` (`next/server`). Doute sur une API : lis `frontend/node_modules/next/dist/docs/`.
