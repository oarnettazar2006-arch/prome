# docs/CODE.md · la carte du code

Pour trouver en une minute où se prend chaque décision. Tenue par la zone Moteur. Contrat des routes : [API.md](API.md). Schémas : [ARCHITECTURE.md](ARCHITECTURE.md).

## Le chemin d'un appel
| Étape | Fichier | Ce qui décide |
|---|---|---|
| 1. La voix devient du texte | `mac/engine.py` | Whisper, sur le Mac |
| 2. Le texte devient une fiche | `frontend/lib/engine/readers.ts`, puis `call/mac.ts`, `call/claude.ts` ou `call/rules.ts` | Ministral sur le Mac, Claude si le Mac ne répond pas, sinon des règles. `checkForm` compare la réponse du modèle aux mots de l'appel |
| 3. Le client et la machine | `call/match.ts`, avec `shops.ts` (les noms), `towns.ts` (les villes) et `listen.ts` (les mots) | Des règles, sur les mots de l'appel. Le modèle ne choisit jamais le client. Un doute donne une question |
| 4. La gravité | `severity.ts`, avec `speech.ts` (ce qui est nié) et `temperature.ts` | Des règles visibles, chacune avec sa raison |
| 5. Les trois pièces probables | `parts.ts`, `learning/model.ts` | Un comptage sur les pannes passées, avec la date comme mur |
| 5 bis. Les pannes passées qui ressemblent | `similar/` | Le Mac propose par le sens (`bge-m3`), des règles de vocabulaire vérifient et complètent. Montrées, jamais utilisées pour choisir les pièces |
| 6. Le technicien | `technician.ts`, `options.ts` | Des règles : site, présence, créneau, pièce à bord, niveau si la panne revient |
| 7. Le brief, lu par le téléphone | `brief.ts`, `recurrence.ts` | Des règles. Chaque phrase vient d'un fait de l'historique |
| 8. Le compte rendu dicté | `report/` | Le même ordre : Ministral, Claude ou des règles. Puis le technicien valide |
| 9. Le dossier accepté | `dossiers.ts`, `mac/dossiers.py` | Le planificateur. Le Mac le garde, le téléphone le lit |
| 10. La journée du technicien | `tournee.ts` | Le planning, la visite envoyée et le camion, lus dans les fichiers. Le technicien corrige |
| 11. « Comment on répare ça ? » | `questions.ts` | Un comptage sur les réparations passées, avec les mots des collègues. Aucun modèle n'écrit la réponse |
| 12. « Quand Charlotte finit ? » | `equipe.ts` | Le planning. Un doute sur la personne donne une question. Aucune note, même demandée |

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

## Ce qui entoure le modèle : `frontend/lib/harness/`
| Fichier | Rôle |
|---|---|
| `tools.ts` | Tout ce que Prome lit, avec les lignes comptées, et les outils prévus, jamais présentés comme branchés |
| `policy.ts` | Ce que Prome fait seul, ce qu'une personne décide, ce qui n'arrive jamais. Chaque route appelle `allow` avant d'agir |
| `controls.ts` | Ce qui arrête le modèle. Chaque ligne nomme sa fonction et son test |
| `refusals.ts` | Ce que le modèle avait proposé et que le code a écarté, en mots courts et sans balise |
| `evals/` | L'examen permanent : 60 cas écrits à la main (`cases.ts`), corrigés par `run.ts`, lancés par `npm run eval` et par la route |
| `harness.test.mjs` | Vérifie que chaque ligne affichée est vraie dans le code |

## Le reste
| Dossier | Contenu |
|---|---|
| `frontend/app/api/` | Les routes. Elles demandent leur droit, vérifient l'entrée, appellent le moteur, formatent la réponse. Aucune décision ici |
| `frontend/lib/client/` | Le code du navigateur : micro, secours, envoi. `machine.ts` décide, `devices.ts` parle au navigateur, `use*.ts` branchent React. Exemples : [CLIENT.md](CLIENT.md) |
| `frontend/lib/data/` | `prepare.mjs` nettoie les fichiers de Paris et de Lyon, deux formats différents. `index.ts` est la seule porte de lecture. `sources.ts` est l'endroit où un outil en direct remplacerait un fichier |
| `frontend/lib/engine/claude.ts` | Le seul endroit qui appelle Claude : délai, refus, plafond de dépense |
| `frontend/lib/engine/caller.ts`, `call/guard.ts` | Qui demande : la scène ou le public. Les limites de débit et de taille |
| `frontend/lib/engine/decision.ts` | La décision de la présidente : quelles pièces ajouter aux camions, et l'effet simulé |
| `frontend/lib/engine/billing.ts` | Ce qu'une visite permet de facturer, d'après les conditions et la grille de Brévane, et la facture qui lui répond |
| `frontend/lib/engine/pertes.ts` | Où l'entreprise perd de l'argent : quatre fuites, aucun euro compté deux fois, et les listes du lundi |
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
npm --prefix frontend run test:engine    les décisions, la boucle, l'appel, le compte rendu, le micro
npm --prefix frontend run eval           l'examen permanent, échecs compris
npm --prefix frontend run scene          toute la démo (ajoute -- --url <adresse> pour le site en ligne)
mac/.venv/bin/python -m unittest discover -s mac
```
Chaque PR passe par le contrôle des secrets, le lint, les tests des données et du moteur, l'examen permanent, puis le build. Sans cela, rien n'entre dans `main`.
