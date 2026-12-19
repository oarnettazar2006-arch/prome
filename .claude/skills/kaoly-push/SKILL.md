---
name: kaoly-push
description: "À lancer à la fin de chaque tâche de code, et quand on dit « c'est fini », « push », « envoie », « ouvre la PR », « fusionne », « mets en ligne ». Mène la tâche jusqu'à la fusion dans main et à la mise en ligne : branche, contrôle de zone et de secrets, build, PR avec preuve, fusion automatique, vérification de l'app en ligne, annonce."
---

# kaoly-push · de la tâche finie à l'app en ligne

Suis les étapes dans l'ordre. Les règles de fond sont dans `AGENTS.md` : ce skill ne les répète pas.
Un contrôle échoue (étapes 4, 7 ou 9) : corrige, puis reprends à l'étape 3.
Après 17h00 : plus aucune fusion. Arrête-toi et dis-le.

1. **Branche.** Lance `git branch --show-current`. Le nom doit être `<oscar|amdy>/<code>-<mot>`, sans accent. Sur `main` : `git switch -c <nom>`. Autre nom (worktree) : `git branch -m <nom>` avant le premier push. Lancement sans code : `<oscar|amdy>/lancement-<mot>`.
2. **PLAN.md.** Passe ton bloc à « fini » dans ce commit. Tâche nouvelle, sans bloc : ajoute-le dans ta partie avec le code choisi par la session principale.
3. **Ajout.** Lance `git status`. Ajoute seulement tes fichiers : `git add <fichiers>`. Jamais `git add -A` à l'aveugle.
4. **Contrôle.**
   - `git diff --cached --stat` : rien hors de ta zone (zone reprise et tâche cédée comprises), aucun `.env` sauf `.env.example`. Un fichier hors zone : `git restore --staged <fichier>`, puis prompt de zone (`AGENTS.md`, partie 2).
   - `git diff --cached -G "sk-ant-|sk-proj-|sb_secret_|_KEY=.|eyJhbGci" --name-only` : la sortie doit être vide. La CI refait ce contrôle.
   - Dataset : aucun fichier de `.kaoly-tmp/` ; un fichier de `data/` seulement si `docs/DONNEES.md` note le oui de l'organisation.
   - Mots retirés : le diff supprime un nom de route, d'écran, de fonction ou de techno ? Cherche ces mots dans `PROJET.md`, `PLAN.md`, `docs/API.md`, `docs/DEMO.md`, `docs/ARCHITECTURE.md`, `DESIGN.md`, `QUESTIONS-JURY.md`, `HACKATHON.md` et `README.md` (`git grep -n -i "<mot>"`). Fichier de ta zone : corrige-le dans cette PR. Fichier de l'autre : prompt de zone, posté avant la fusion, avec son lien dans la PR.
5. **Commit.** `git commit -m "<type>: <résumé en anglais>"`. Types : feat, fix, chore, docs, style.
6. **Mise à jour.** `git fetch origin`, puis `git merge origin/main`. Conflit dans ta zone : résous-le. `package-lock.json` : règle des bibliothèques (`AGENTS.md`, partie 2). Autre conflit hors zone : `git merge --abort`, puis prompt de zone.
7. **Vérification.** `node scripts/verifier.mjs`. Il lance le lint puis le build, et écrit la fin de la sortie dans `.kaoly-tmp/preuve.txt`. Échec : rien ne part, corrige.
8. **PR.** `git push -u origin HEAD`. PR déjà ouverte : le push suffit, passe à l'étape 9.
   Sinon, écris le corps dans `.kaoly-tmp/pr.md` : ce qui change (2 lignes), le critère de la grille servi, la preuve (contenu de `.kaoly-tmp/preuve.txt`), le bloc de PLAN.md, les liens des prompts de zone.
   Puis `gh pr create --base main --title "<code> · <titre>" --body-file .kaoly-tmp/pr.md`.
   Tâche d'interface : quand Vercel poste le lien de préversion dans la PR, ouvre-le et montre le résultat à l'humain.
9. **Fusion.**
   - Lis la protection : `gh api repos/<owner>/<nom>/branches/main`. Elle est complète si `protected` vaut `true` et si `protection.required_status_checks.contexts` contient `build`. Repli : AGENTS.md partie 11 indique « vérifiée par Oscar : build exigé ».
   - Protection complète : `gh pr merge <n°> --auto --squash`. GitHub fusionne seul quand le check est vert.
   - Sinon : ne fusionne pas. Écris dans le Tableau « Oscar : protection de main absente, PR <n°> en attente ».
   - Check rouge : corrige sur la même branche. Après 3 essais rouges : écris le blocage dans le Tableau et arrête-toi.
10. **Après la fusion : en ligne.**
    - `--auto` rend la main tout de suite : attends que `gh pr view <n°> --json state --jq .state` affiche `MERGED` (une vérification par minute, 10 min au plus). Check devenu rouge pendant l'attente : retourne à l'étape 9.
    - Lis le commit fusionné : `gh pr view <n°> --json mergeCommit --jq .mergeCommit.oid`.
    - Lance `node scripts/prod.mjs --commit <oid> --attendre`. Il attend le déploiement Vercel (6 min au plus) et affiche OK quand la prod sert ce commit.
    - Échec : priorité 1 (`AGENTS.md`, partie 6). Écris-le dans le Tableau avec la sortie de `.kaoly-tmp/prod.txt`.
    - Tâches débloquées : `git fetch origin`, puis `git grep -n "Bloquée par" origin/main -- PLAN.md`, et garde les blocs qui citent ton code. Pour chacun, écris dans le Tableau, avec le prénom et sans `@` : « Amdy : A05 débloquée (O03 fusionnée) ». Ne modifie pas la partie de l'autre.
    - Tâche suivante dans la même session : `git fetch origin`, puis `git switch -c <branche suivante> origin/main`.
