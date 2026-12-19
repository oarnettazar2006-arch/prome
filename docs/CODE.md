# docs/CODE.md · la carte du code

Pour trouver en une minute où se prend chaque décision. Tenue par la zone Moteur. Contrat des routes : [API.md](API.md). Schémas : [ARCHITECTURE.md](ARCHITECTURE.md).

## Le chemin d'un appel
| Étape | Fichier | Ce qui décide |
|---|---|---|
| 1. La voix devient du texte | `mac/engine.py` | Whisper, sur le Mac |
| 2. Le texte devient une fiche | `frontend/lib/engine/readers.ts`, puis `call/mac.ts`, `call/claude.ts` ou `call/rules.ts` | Ministral sur le Mac, Claude si le Mac ne répond pas, sinon des règles. `checkForm` compare la réponse du modèle aux mots de l'appel |
| 3. Le client et la machine | `call/match.ts` | Des règles. Un doute donne une question, jamais un choix au hasard |
| 4. La gravité | `severity.ts` | Des règles visibles, chacune avec sa raison |
| 5. Les trois pièces probables | `parts.ts`, `learning/model.ts` | Un comptage sur les pannes passées, avec la date comme mur |
| 5 bis. Les pannes passées qui ressemblent | `similar/` | Le Mac propose par le sens (`bge-m3`), des règles de vocabulaire vérifient et complètent. Montrées, jamais utilisées pour choisir les pièces |
| 6. Le technicien | `technician.ts`, `options.ts` | Des règles : site, présence, créneau, pièce à bord, niveau si la panne revient |
| 7. Le brief, lu par le téléphone | `brief.ts`, `recurrence.ts` | Des règles. Chaque phrase vient d'un fait de l'historique |
| 8. Le compte rendu dicté | `report/` | Le même ordre : Ministral, Claude ou des règles. Puis le technicien valide |
| 9. Le dossier accepté | `dossiers.ts`, `mac/dossiers.py` | Le planificateur. Le Mac le garde, le téléphone le lit |

Les chemins courts partent de `frontend/lib/engine/`.

## La boucle d'apprentissage : `learning/`
| Fichier | Rôle |
|---|---|
| `exam.ts` | L'examen : apprendre sur l'année 1, vérifier sur l'année 2, une barre qui monte avec le nombre de règles testées |
| `search.ts` | Prome compare seul des idées sur l'année 1. Une idée ne voit l'année 2 qu'une fois retenue |
| `rules.ts` | Cinq croyances du métier, passées au même examen |
| `correction.ts` | Une correction humaine devient une règle. Une pièce passe l'examen. Une gravité reste une consigne, sans score |
| `journal.ts` | Ce que Prome a gardé, rejeté, ou n'a pas pu conclure |
| `curve.ts`, `history.ts` | La courbe mois par mois, et les visites prêtes pour l'examen |

Le verdict renvoyé par un navigateur n'est jamais cru : l'examen est refait.

## Le reste
| Dossier | Contenu |
|---|---|
| `frontend/app/api/` | Les routes. Elles vérifient l'entrée, appellent le moteur, formatent la réponse. Aucune décision ici |
| `frontend/lib/data/` | `prepare.mjs` nettoie les fichiers de Paris et de Lyon, deux formats différents. `index.ts` est la seule porte de lecture |
| `frontend/lib/engine/claude.ts` | Le seul endroit qui appelle Claude : délai, refus, plafond de dépense |
| `frontend/lib/engine/caller.ts`, `call/guard.ts` | Qui demande : la scène ou le public. Les limites de débit et de taille |
| `frontend/lib/engine/decision.ts` | La décision de la présidente : quelles pièces ajouter aux camions, et l'effet simulé |
| `frontend/lib/api/types.ts` | Le contrat, partagé par les routes et les écrans |
| `frontend/scripts/scene.mjs` | Joue toute la démo contre une app, en local ou en ligne, et vérifie chaque réponse |
| `mac/` | Le service local : Whisper, Ministral, bge-m3 et ChromaDB. Il ne connaît aucune règle métier |

## Trois règles tenues partout
1. **Un modèle propose, le code vérifie.** Un mot que personne n'a dit n'entre pas dans une fiche.
2. **La date est un mur.** Une proposition datée du 1er décembre ne lit aucune visite de ce jour ou d'après.
3. **Aucune personne n'est notée.** Les techniciens sont comparés par groupes, et aucun taux individuel ne sort du moteur.

## Vérifier
```text
npm --prefix frontend run test:data      les données préparées contre les fichiers d'origine
npm --prefix frontend run test:engine    les décisions, la boucle, l'appel, le compte rendu
npm --prefix frontend run scene          toute la démo (ajoute -- --url <adresse> pour le site en ligne)
mac/.venv/bin/python -m unittest discover -s mac
```
Chaque PR passe par le contrôle des secrets, le lint, les tests des données et du moteur, puis le build. Sans cela, rien n'entre dans `main`.
