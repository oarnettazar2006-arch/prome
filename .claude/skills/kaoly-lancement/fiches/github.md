# GitHub : création et réglages du dépôt

Remplace `<owner>/<nom>` par le dépôt du jour. Lance chaque commande dans le dossier du dépôt.

## Partie 0 · Premier commit et dépôt public

Le squelette est prêt et `node scripts/verifier.mjs` affiche « OK ».

```text
git add -A
git commit -m "chore: neutral skeleton and team kit"
gh repo create <owner>/<nom> --public --source . --remote origin --push
```

Preuve : `gh repo view <owner>/<nom> --json visibility,url` affiche `PUBLIC`, et `gh run list --limit 1` montre la CI lancée sur `main`.
Ce push direct a lieu avant la protection de `main`. Ensuite, tout passe par une PR.

## Partie 1 · Options de fusion

```text
gh repo edit <owner>/<nom> --enable-auto-merge --delete-branch-on-merge --enable-squash-merge --enable-merge-commit=false --enable-rebase-merge=false
```

Preuve : `gh api repos/<owner>/<nom> --jq "{auto: .allow_auto_merge, suppression: .delete_branch_on_merge, squash: .allow_squash_merge}"` affiche trois `true`.

## Partie 2 · Collaborateur

```text
gh api -X PUT repos/<owner>/<nom>/collaborators/<login GitHub d'Amdy> -f permission=push
```

Preuve : la commande renvoie une invitation. Amdy l'accepte (skill, mode « rejoindre »).

## Partie 3 · Protection de main (après le 1er passage de la CI)

Le dépôt est public : la protection de branche y est gratuite.

Écris ce fichier dans `.kaoly-tmp/protection.json` :

```json
{
  "required_status_checks": { "strict": false, "contexts": ["build"] },
  "enforce_admins": true,
  "required_pull_request_reviews": { "required_approving_review_count": 0 },
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false
}
```

```text
gh api -X PUT repos/<owner>/<nom>/branches/main/protection --input .kaoly-tmp/protection.json
```

Preuve : `gh api repos/<owner>/<nom>/branches/main --jq "{p: .protected, checks: .protection.required_status_checks.contexts}"` affiche `true` et `["build"]`. Note-le dans `AGENTS.md`, partie 11 : « vérifiée par Oscar le HHhMM : build exigé ».

- `required_approving_review_count: 0` : une PR est obligatoire, une approbation ne l'est pas.
- `strict: false` : une PR n'a pas besoin d'être à jour avec `main`. La CI tourne aussi sur `main` après chaque fusion.
- Sans check obligatoire, `gh pr merge --auto` fusionne tout de suite. La protection est donc indispensable.
- Le check de Vercel n'est pas exigé : un déploiement de préversion lent ne doit pas bloquer la fusion.

## Partie 4 · Tableau

1. Copie `.claude/skills/kaoly-lancement/modeles/tableau.md` vers `.kaoly-tmp/tableau.md`.
2. Remplis le lien vers `PLAN.md` sur GitHub et l'URL en ligne. Plus aucun `<...>` ne doit rester.
3. Crée et épingle :

```text
gh issue create --title "Tableau" --body-file .kaoly-tmp/tableau.md
gh issue pin <n°>
```

Note le n° dans `AGENTS.md`, partie 11.

## Partie 5 · Relecture automatique (facultatif)

CodeRabbit relit chaque PR et la commente. Gratuit pour un dépôt public. Il ne bloque pas la fusion.
À installer seulement s'il reste du temps à 10h05 : https://github.com/apps/coderabbitai, Install, Only select repositories, le dépôt du jour.
