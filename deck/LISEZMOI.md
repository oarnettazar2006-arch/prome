# Le deck de Prome

Le deck de la finale, en anglais. Cinq slides animées, sans aucune connexion, sauf le bouton qui ouvre l'app.

- **Voir vite** : [`deck-prome-en.pdf`](deck-prome-en.pdf), lisible dans GitHub.
- **Voir animé** : télécharge le dépôt, puis ouvre `deck/index.html` dans Chrome.

| Touche | Effet |
|---|---|
| Flèche droite, espace, clic | Étape suivante |
| Flèche gauche | Étape précédente |
| Entrée, sur la slide 3 | Ouvre l'app en ligne |
| S, sur la slide 3 | Montre une capture de secours |
| L | Anglais ou français |
| P | Notes et chrono |
| F | Plein écran |

## D'où viennent les chiffres

| Chiffre | Source |
|---|---|
| Ce qui s'échappe en un an, et ses quatre causes | Fichiers de Brévane, du 01.12.2025 au 30.11.2026, à ses propres tarifs. C'est la taille du problème, pas un gain promis |
| Retours évités, heures rendues, pièces à acheter | Simulation sur l'année passée : `GET /api/decision`. Estimé |
| 13 visites, 11 techniciens, 3 pompes de vidange | Machine EQ-242112, `data/interventions/interventions_idf.csv` |
| Visites à faire pour payer Prome | Prix annuel pour 44 camions, divisé par une visite au tarif minimum (79 € et 92 €). Estimé |

Polices : Barlow Condensed, Inter et JetBrains Mono, licence OFL, dans `assets/fonts/`. Animations : GSAP.
Construit avec Claude Code, comme le reste du projet.
