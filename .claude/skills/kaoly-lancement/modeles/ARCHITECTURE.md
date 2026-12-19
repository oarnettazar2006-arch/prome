# docs/ARCHITECTURE.md · schémas

Écrit à l'étape 3 de `kaoly-lancement`. Tenu par la zone Moteur. Les deux schémas sont recopiés dans `README.md` (fiche 09).
Règles : Mermaid, libellés entre guillemets, 12 boîtes au plus, le vrai code et pas une intention, pas de copie de prompt.

## Schéma 1 · workflow IA du produit

Pars du modèle de `.claude/skills/kaoly-lancement/modeles/README.md`, partie « AI workflow ». Remplace chaque boîte par ce que fait vraiment le code : fichiers lus, modèle appelé (nom exact), schéma de sortie, seuil d'approbation, journal.

## Schéma 2 · comment on l'a construit

Pars du modèle de la partie « How we built it ». Mets les vraies étapes de la journée : sous-agents lancés, idée choisie et pourquoi, sessions et worktrees, PR fusionnées, déploiements.

## Choix techniques
| Choix | Pourquoi | Alternative écartée |
|---|---|---|
