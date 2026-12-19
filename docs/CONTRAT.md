# Contrat Prome pour Brévane Froid & Cuisine

Proposition du 19 décembre 2026, écrite pour la présidente. Brévane est l'entreprise fictive du cas : ce contrat n'est pas signé.

## Ce que Brévane achète
Prome écoute l'appel, remplit la fiche, propose les pièces et le technicien, prépare la visite, et apprend de chaque correction.
Une personne de Brévane décide à chaque étape.

## Le prix
| Étape | Périmètre | Prix hors taxes |
|---|---|---|
| **Essai, 4 semaines** | 10 camions de Paris | **1 000 €**, installation comprise, pièces en plus |
| **Ensuite, par mois** | 44 camions de Paris | **20 € par camion**, soit 880 € par mois et 10 560 € par an |

- L'installation est comprise dans l'essai. Aucun prix par appel ni par utilisateur.
- Les pièces à ajouter dans les 44 camions sont achetées par Brévane : 9 931 € la première année.

## Pourquoi ce prix
- Prome estime pouvoir éviter environ 300 retours par an à Paris. C'est une simulation sur les données de Brévane, pas une promesse.
- Un retour prend 104 minutes, trajet compris. 300 retours font 520 heures, soit environ 13 800 € de salaires par an.
- **62 visites de plus par an paient l'abonnement**, sur environ 300 créneaux libérés. Chaque visite est comptée au tarif minimum de Brévane : un déplacement à 79 € et une heure à 92 €.
- Sans aucune visite de plus, il faut environ 230 retours évités par an, en comptant seulement les salaires.
- La première année, avec l'essai et les pièces, le coût est de 21 491 €, soit 126 visites de plus.
- L'essai seul : environ 5 des 293 visites encore facturables le paient (61 211 € en tout, 209 € en moyenne).

## Comment on juge l'essai
1. Pendant 4 semaines, 10 camions travaillent avec Prome. Les 34 autres ne changent rien.
2. On compare la part des pièces demandées qui étaient à bord : 25 % aujourd'hui. On en attend environ 34 %. Sur 10 camions, cela fait environ 70 demandes : une première indication, pas une preuve.
3. On compte aussi les retours, mais on ne conclut pas dessus : environ 5 de moins attendus en un mois, c'est trop peu pour être sûr.
4. La présidente garde Prome, prolonge l'essai ou arrête.

## Les règles
- **Sans engagement** : Brévane arrête à la fin de n'importe quel mois.
- **Lecture seule** : Prome lit les fichiers de Brévane et n'écrit dans aucun de ses outils.
- **Les données restent à Brévane.** À l'arrêt, elles sont effacées et les leçons apprises lui sont remises.
- **Aucune note sur une personne** : Prome ne classe jamais les techniciens.
- L'appelant est prévenu au début de l'appel qu'il est écouté.

## Sources
- Retours évités, pièces et prix d'achat : `GET /api/decisions/direction`.
- Durée d'un retour : 4 201 retours de Paris sur 12 mois, `data/interventions/interventions_idf.csv`.
- Pièces à bord : 1 004 sur 3 996 demandées à Paris en 12 mois, même route.
- Salaires : bas des tranches de `data/rh/salaries.csv` pour les 44 techniciens en poste à Gennevilliers, divisé par 1 607 heures, soit 26,56 € de l'heure. Estimation prudente.
- Seuil de 62 visites : 10 560 € divisés par 171 €, tarifs de Paris hors taxes, `data/documents/grille_tarifaire_2026.md`.
- Seuil de 230 retours : 10 560 € divisés par 46 € de salaire par retour.
