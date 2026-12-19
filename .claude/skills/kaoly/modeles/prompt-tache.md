# Modèle : lancer une sous-session

Un seul message, en mode auto. Le /goal lance le travail tout de suite : sa condition sert de consigne.
Remplace chaque `<...>`. La condition fait 4 000 caractères au plus.
Avant de lancer : écris le code de la tâche dans ta partie de `PLAN.md`. Choisis le modèle : Sonnet par défaut, Opus pour une tâche dure.
Dans cmux : ouvre un nouvel espace de travail, lance `claude -w <code>`, puis colle ce message (ou dicte-le).

```text
/goal La tâche <code> de PLAN.md est livrée. Fini quand : (1) <résultat visible, par exemple « la page /inbox affiche les factures du dataset avec leur source »> ; (2) `node scripts/verifier.mjs` passe et sa sortie est affichée ; (3) la PR vers main est ouverte avec le skill kaoly-push et fusionnée, puis `node scripts/prod.mjs` affiche OK, ou le blocage est écrit dans le Tableau ; (4) <preuve : résultat montré à l'humain, ou sortie du test>. Contexte : <2 phrases : pourquoi cette tâche, ce qui la bloque ou ce qu'elle débloque>. Contraintes : suis AGENTS.md ; modifie seulement <dossiers> et ton bloc de PLAN.md. <Tâche qui lit les données : lis d'abord docs/DONNEES.md.> <Tâche qui appelle un modèle : suis la fiche 10 du skill kaoly (sécurité).> <Tâche d'interface : lis d'abord frontend/AGENTS.md et DESIGN.md ; utilise shadcn.> Crédits autorisés : <non | oui, prénom, HHhMM, montant>. Termine par kaoly-push. Ou arrête après 40 tours : écris alors le blocage dans le Tableau.
```

## Règles

- Une bonne condition a un état final mesurable, une preuve énoncée et les contraintes à garder.
- Le juge lit seulement la conversation. Il ne lance aucune commande et ne lit aucun fichier. Fais donc afficher chaque preuve.
- Claude : `/goal` seul affiche l'état. `/goal clear` l'arrête.
- Deux sous-sessions ne touchent jamais les mêmes fichiers. Si deux tâches doivent modifier le même fichier, fais-les l'une après l'autre.
