# Le deck de Prome

Le deck de la finale, en anglais. Sept slides animées, sans aucune connexion, sauf le bouton qui ouvre l'app.

- **Voir vite** : [`deck-prome-en.pdf`](deck-prome-en.pdf), lisible dans GitHub.
- **Voir animé** : télécharge le dépôt, puis ouvre `deck/index.html` dans Chrome.

| Touche | Effet |
|---|---|
| Flèche droite, espace, clic | Étape suivante |
| Flèche gauche | Étape précédente |
| Entrée, sur la slide 3 | Ouvre l'app en ligne |
| S, sur la slide 3 | Montre une capture de secours |
| Q | Montre ou cache le QR code de l'app iPhone, sur la dernière slide |
| L | Anglais ou français |
| P | Notes et chrono |
| F | Plein écran |

## D'où viennent les chiffres

| Chiffre | Source |
|---|---|
| Ce qui s'échappe en un an, et ses causes. Un billet = un vrai retour, 106 € en moyenne | Fichiers de Brévane, du 01.12.2025 au 30.11.2026, à ses propres tarifs. C'est la taille du problème, pas un gain promis |
| 22, 57, puis 71 fois sur 100 ; 14 idées, une gardée | `GET /api/apprentissage` : premier mois de la courbe (décembre 2024, 252 pannes), puis l'examen sur 3 865 pannes de l'année 2 |
| Retours évités, heures rendues, pièces à acheter | Simulation sur l'année passée : `GET /api/decision`. Estimé |
| 13 visites, 11 techniciens, 3 pompes de vidange | Machine EQ-242112, `data/interventions/interventions_idf.csv` |
| 15 semaines, 74 jours | 520 heures, en semaines de 35 heures et journées de 7 heures |
| Jusqu'à 51 300 € par an | 300 créneaux x 171 €, si tous sont remplis. Estimé (`docs/CHIFFRES.md`, partie 2) |
| 61 211 € encore à facturer | 293 visites au 01.12.2026, `GET /api/pertes`, `aFaireLundi`. Une partie partirait dans la facturation normale |
| Visites à faire pour payer Prome | Prix annuel pour 44 camions, divisé par une visite au tarif minimum (79 € et 92 €). Estimé |
| 1 000 € l'essai, puis 20 € par camion et par mois | `docs/CONTRAT.md` et le devis. Hors taxes, installation comprise, pièces en plus |

La dernière slide reste à l'écran pendant les questions : l'emblème y tourne sans fin.
Son QR code ouvre l'écran d'appel sur le site (`/appel`) : chacun joue un appel, calculé en direct. Celui de l'app iPhone (TestFlight) est prêt, mais caché tant que le lien n'accepte pas de testeurs.

Le deck remplit la fenêtre, quelle que soit sa forme : les textes gardent leur place, les fonds vont jusqu'aux bords.

Fond : celui du site, en 4K, avec son grain à part (`assets/img/grain.png`).
Polices : Barlow Condensed, Inter et JetBrains Mono, licence OFL, dans `assets/fonts/`. Animations : GSAP.
Construit avec Claude Code, comme le reste du projet.
