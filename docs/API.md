# docs/API.md · contrat entre interface et moteur

v1 du 19.12 à 11h40. Tenue par la zone Moteur (Oscar).
Le changer : préviens l'autre d'abord, puis annonce-le dans le Tableau.

## Base
- En local : `http://localhost:3000/api` · en ligne : `<adresse Vercel>/api`
- Format : JSON. Erreur : `{ "error": { "code": "...", "message": "..." } }`, message simple en français.
- Fausses données : si `NEXT_PUBLIC_USE_MOCKS=1`, le client lit `frontend/lib/mocks/<route>.json`.
- Chaque réponse calculée contient `"moteur": "mac"` ou `"moteur": "cloud"`. L'interface l'affiche tel quel.
- Une case inconnue vaut `null`. Jamais de valeur inventée.
- Les clients, machines, visites et stocks des exemples viennent du jeu de données. L'ordre des pièces est provisoire : il compte seulement les cas semblables.

## Routes

### `GET /api/health`
- Sortie : `{ "ok": true, "commit": "<sha ou local>" }` · Statut : réel

### `GET /api/moteur`
- Sortie : `{ "moteur": "mac", "macJoignable": true }`
- Modèle : non · Statut : à faire (O06). Avant O06, répond toujours `cloud`.

### `POST /api/appels`
- Entrée : audio (`multipart/form-data`, champ `audio`, 2 min et 4 Mo au plus) ou `{ "texte": "..." }` (2 000 caractères au plus)
- Sortie :
```json
{
  "moteur": "cloud",
  "transcription": "Bonjour, c'est la Boulangerie du Quartier, ma machine à glaçons ne fait plus de glace.",
  "fiche": {
    "client": {
      "id": "CLI-11076",
      "nom": "Boulangerie du Quartier",
      "ville": "Paris 6e",
      "sousContrat": false
    },
    "machine": {
      "id": "EQ-116983",
      "type": "Machine à glaçons",
      "marque": "Glacéo"
    },
    "symptome": "ne fait plus de glace"
  },
  "gravite": {
    "niveau": "P1",
    "raisons": [
      "Panne totale",
      "10 visites en 12 mois sur cette machine"
    ]
  },
  "questionsAPoser": []
}
```
- Doute sur le client : `client` vaut `null` et `questionsAPoser` contient la question.
- Erreurs : `audio_trop_long`, `audio_illisible`, `trop_de_demandes`
- Modèle : oui (transcription et fiche) · Statut : à faire (O03)

### `POST /api/propositions`
- Entrée : `{ "fiche": {...}, "lecons": [], "date": "2026-12-01", "creneau": "08:00-10:00", "similaires": [{ "ref": "...", "distance": 0.12 }] }`
- `fiche.machine.id` doit exister dans le jeu de données : type et marque sont lus là, pas dans la fiche.
- `lecons`, `date`, `creneau`, `similaires` sont facultatifs. `date` : jour de la proposition, par défaut le 01.12.2026 (jour de l'export). Les visites de ce jour ou d'après ne sont jamais lues.
- `creneau` : sans lui, le planning n'est pas vérifié. `similaires` : cas proches venus d'un moteur de recherche (référence de pièce, distance cosinus), 100 au plus, combinés au calcul simple. `lecons` : leçons tirées de corrections, telles que rendues par `POST /api/decisions`, 50 au plus. Seul leur champ `regle` est lu : le verdict est recalculé, celui du navigateur n'est jamais cru.
- Corps : 16 Ko au plus. Erreurs : `entree_invalide`, `entree_trop_longue` (413), `date_invalide`, `creneau_invalide`.
- Sortie (exemple réel : machine EQ-242112, Frigonord, au 01.12.2026) :
```json
{
  "moteur": "cloud",
  "date": "2026-12-01",
  "pieces": [
    {
      "ref": "ELECV-FRI-100",
      "libelle": "Électrovanne d'arrivée d'eau Frigonord 100",
      "casSemblables": 108,
      "casAutresMarques": 522,
      "magasin": { "site": "Gennevilliers", "quantite": 7 },
      "autreSite": { "site": "Vénissieux", "quantite": 0 },
      "camions": [{ "matricule": "E085", "prenom": "Mathieu", "site": "Gennevilliers", "quantite": 1 }],
      "disponibilite": { "statut": "magasin", "texte": "En stock à Gennevilliers (7)" }
    }
  ],
  "technicien": {
    "matricule": "E073",
    "prenom": "Charlotte",
    "raisons": [
      "Même site que le client",
      "Présent ce jour",
      "Libre sur le créneau",
      "A en camion : Pompe de vidange Frigonord 100"
    ]
  },
  "casSemblables": 293,
  "recurrence": {
    "regle": "piece_repetee",
    "motif": "Pompe de vidange changée 3 fois entre novembre 2025 et avril 2026",
    "nombre": 3
  },
  "leconsAppliquees": [
    {
      "id": "trouvee-autresMarques",
      "texte": "Regarder aussi les pannes des autres marques, sur le même type d'appareil.",
      "statut": "gardee",
      "appliquee": true,
      "gravite": null
    }
  ],
  "raison": null
}
```
- `leconsAppliquees` : les leçons qui concernent cet appel. Celles que Prome a trouvées seul et gardées comptent toujours, sans rien envoyer. Une pièce corrigée passe en premier si l'examen la garde, sinon `appliquee` vaut `false`. Une gravité corrigée remplit `gravite`.
- `casAutresMarques` : cas passés du même type, chez les autres marques, avec une pièce de la même famille.
- La liste `pieces` en donne 3 (une seule montrée ici). `casSemblables` d'une pièce : cas passés de ce type et de cette marque où elle a servi. `casSemblables` en bas : tous les cas passés de ce type et de cette marque.
- `magasin` : magasin du site du client. `autreSite` : magasin de l'autre site. `camions` : camions des techniciens présents ce jour, 3 au plus.
- `disponibilite.statut` : `magasin` (magasin du site du client), `camion` (camion d'un technicien présent, du site du client), `autre_site` (magasin ou camion de l'autre site, le texte le dit) ou `indisponible` (introuvable partout : à commander).
- Machine inconnue ou sans cas passé : `pieces` vide, `technicien` `null`, `raison` explique. Rien n'est inventé.
- `technicien` ne contient jamais de score ni de taux de réussite. Il vient toujours du site du client. Règles, dans l'ordre : même site, présent, libre sur le créneau, pièces probables à bord (somme de leurs probabilités), niveau senior ou confirmé si la panne revient.
- Personne de libre sur le site : `technicien` `null` et `raison` le dit, par exemple « Personne de libre à Gennevilliers sur ce créneau. Créneaux libres ce jour-là : 10:00-12:00. »
- `options` : 1 à 3 choix de technicien, le planificateur tranche. `technicien` reste le choix conseillé. Chaque option : `{ "type", "conseille", "techniciens": [{ "matricule", "prenom" }], "raisons": [], "limite": null }`. `techniciens` est une liste (un duo viendra plus tard), `limite` est `null` pour l'instant. Toutes les options respectent les filtres : même site, présent ce jour, libre sur le créneau. Types, dans cet ordre :
  - `piece_a_bord` : le conseillé a une pièce probable dans son camion.
  - `habitude` : le plus de dépannages terminés sur ce type de machine dans les 12 mois avant la date. La raison donne le nombre, et « A déjà fait une visite sur cette machine » si c'est vrai. C'est un fait, jamais une promesse : l'habitude n'améliore pas le premier passage.
  - `niveau` : un senior. Entre plusieurs : pièce probable à bord, puis le moins chargé ce jour-là.
  - `charge` : seulement pour le conseillé quand personne n'a de pièce à bord et qu'il ne gagne rien d'autre ; la raison le dit.
  - La même personne qui gagne deux options a une seule carte, avec le premier type et toutes les raisons. Une seule option est `conseille: true`, toujours la même personne que `technicien`. Aucune raison ne contient de taux, de score ni de mot de réussite. `options` est vide quand `technicien` est `null`.
- `recurrence` : `null`, ou `{ "regle", "motif", "nombre" }`. La panne revient si un dépannage ou un retour terminé a eu lieu sur la machine dans les 90 jours avant la date (`90_jours` ; une visite « client absent, rien fait » ne compte pas), ou si une même famille de pièce (premier segment de la référence) a été remplacée au moins deux fois en 12 mois, le dernier remplacement datant de moins de 12 mois (`piece_repetee`). Un remplacement est une visite terminée et résolue qui cite la pièce : une pièce seulement commandée ne compte pas. Exemple pour EQ-242112 : `{ "regle": "piece_repetee", "motif": "Pompe de vidange changée 3 fois entre novembre 2025 et avril 2026", "nombre": 3 }`.
- Qualité mesurée sur 2 137 dépannages de Paris (appris avant le 01.06.2026, testés ensuite) : la pièce est dans les 3 propositions dans 59,9 % des cas avec le calcul de départ, 71,2 % avec la leçon gardée. `npm --prefix frontend run test:engine`.
- Modèle : non · Statut : réel (O04). `moteur` vaut `cloud` jusqu'à O06.

### `GET /api/machines/{id}/brief`
- Sortie :
```json
{
  "machine": {
    "id": "EQ-116983",
    "type": "Machine à glaçons",
    "marque": "Glacéo"
  },
  "nbVisites": 10,
  "nbTechniciens": 8,
  "visites": [
    {
      "date": "2026-07-23",
      "technicien": "Stéphane",
      "type": "depannage",
      "resultat": "resolu",
      "compteRendu": "ne fait plus de glaçons : resserrage connexions, ok.",
      "source": "INT-IDF-2026-11080"
    },
    {
      "date": "2026-11-25",
      "technicien": "Bruno",
      "type": "depannage",
      "resultat": "piece_a_commander",
      "compteRendu": "ne fait plus de glaçons. Besoin électrovanne d'arrivée d'eau ELECV-GLA-107, non dispo. Mise en sécurité, revisite.",
      "source": "INT-IDF-2026-18172"
    },
    {
      "date": "2026-11-26",
      "technicien": "Océane",
      "type": "revisite",
      "resultat": "resolu",
      "compteRendu": "Diag : électrovanne d'arrivée d'eau HS. Changé (ELECV-GLA-107). RAS.",
      "source": "INT-IDF-2026-18173"
    }
  ],
  "faits": {
    "nbVisites12Mois": 10,
    "nbTechniciens12Mois": 8,
    "piecesChangees": [
      { "piece": "électrovanne d'arrivée d'eau", "date": "2026-05-15", "technicien": "Sandrine" },
      { "piece": "électrovanne d'arrivée d'eau", "date": "2026-11-26", "technicien": "Océane" }
    ],
    "pieceRepetee": {
      "piece": "électrovanne d'arrivée d'eau",
      "fois": 2,
      "derniere": "2026-11-26",
      "moinsDeSixMois": false
    },
    "tantQueTuEsLa": null,
    "panneNonReglee": null,
    "sousContrat": false
  },
  "aDemander": {
    "champ": "cause_panne",
    "phrase": "Prends en photo l'électrovanne d'arrivée d'eau en place, avec ce qui l'entoure.",
    "raison": "Cette pièce a déjà été changée deux fois : une photo aide à trouver la cause."
  },
  "texteALire": "L'électrovanne d'arrivée d'eau a été changée deux fois en moins d'un an, la dernière fois le 26 novembre. Cherche la cause plutôt que de la changer encore. Dix visites en un an sur cette machine, huit techniciens différents. Prends en photo l'électrovanne d'arrivée d'eau en place, avec ce qui l'entoure."
}
```
- Paramètre facultatif `?date=AAAA-MM-JJ` (défaut `2026-12-01`, jour de l'export). Le brief d'un jour ne lit jamais une visite de ce jour ou d'après.
- `nbVisites`, `nbTechniciens` : toutes les visites avant la date (le dataset commence le 01.12.2024). `faits.nbVisites12Mois` et `faits.nbTechniciens12Mois` : les 12 derniers mois, ceux que le texte dit.
- `visites` : les 3 dernières, la plus récente en dernier, chacune avec sa source. Technicien = prénom.
- `faits` : `piecesChangees` (nom courant, jamais la référence), `pieceRepetee` (même famille de pièce changée au moins 2 fois sur 12 mois, le dernier changement ayant moins de 12 mois ; `moinsDeSixMois` vaut `true` seulement si les changements tiennent en moins de 183 jours, et le texte dit « six mois » ou « un an » en conséquence ; règle et détection de la pièce changée communes au brief et aux propositions, dans `lib/engine/recurrence.ts` ; les recharges de fluide ne comptent pas), `tantQueTuEsLa` (autre machine du même client avec le plus de dépannages terminés sur les 12 mois avant la date, 3 au moins, la plus ancienne à égalité : `{ machineId, type, nbPannes, phrase }`, ou `null` ; toujours rempli, même si la phrase ne rentre pas dans les 60 mots), `panneNonReglee` (date, ou `null`), `sousContrat`.
- `aDemander` : `null`, ou une seule demande `{ "champ", "phrase", "raison" }`. Ordre : charge de gaz absente sur une machine qui a un fluide (`charge_kg`), date de mise en service absente (`mise_en_service`), pièce répétée sans cause connue (`cause_panne`). `machine_id` sert quand la machine n'est pas retrouvée (`briefMachineInconnue`).
- `texteALire` : français parlé, 60 mots au plus, se termine par la phrase de `aDemander`. Pas de prénom hors collègues, pas de reproche, pas de score.
- Erreurs : `identifiant_invalide` (400), `date_invalide` (400), `machine_inconnue` (404).
- Pas de `moteur` dans la réponse : aucun modèle d'IA. Le texte est construit à partir des faits, donc il ne peut rien inventer et marche aussi sans le Mac.
- Modèle : non · Statut : fait (O05)

### `GET /api/decisions/direction`
- Sortie : `{ "moteur", "carte", "effets", "pieces", "budget", "mesures", "limites" }`. Types : `DecisionDirectionResponse` dans `frontend/lib/api/types.ts`.
- `carte` : la carte de décision de `DESIGN.md` (partie 4) : `contexte`, `detection`, `preuves`, `recommandation`, `gain`, `gain_type: "estime"`, `suivi`, `statut: "en_attente"`. L'écran montre la recommandation : « Acheter environ 10 000 € de pièces pour les camions de Paris, et éviter environ 300 retours par an. »
- `effets` : trois nombres de retours évités par an, chacun avec sa phrase d'explication. `ideal` : chaque pièce remplacée aussitôt (398). `avecRuptures` : multiplié par le taux de présence réel mesuré, 1 004 sur 1 184, soit 85 % (337). `prudent` : bas de la marge statistique à 95 %, arrondi vers le bas à la cinquantaine (300). C'est lui qui est affiché.
- `pieces` : une ligne par métier et par pièce, meilleur rapport fréquence sur prix d'abord : `ref`, `libelle`, `metier`, `prixAchatHt`, `nbCamions`, `coutHt`, `demandesAn1`, `retoursEvites`. 484 pièces à poser (couples camion et pièce), 15 références, 9 931 € HT.
- `mesures` : années d'apprentissage et de mesure, présence en camion (`kitPresent` 1 004 sur 1 184, `demandePresente` 1 004 sur 3 996), achat des remplacements dans l'année (10 662 € HT). `limites` : phrases à montrer.
- Méthode : Paris, dépannages terminés, techniciens actifs, pièce citée dans le compte rendu. Liste choisie sur l'année 1 (01.12.2024 au 30.11.2025), effet mesuré sur l'année 2 (01.12.2025 au 30.11.2026). Rien de l'année 2 ne sert au choix. Budget sous 10 000 € HT. Cible d'un couple camion et pièce : la plus grande de ses lignes dans `stock_vehicules.csv`.
- Même liste pour tous les techniciens d'un métier. On ne dit pas « la bonne pièce pour chaque technicien ».
- Aucune entrée. Calculée à chaque démarrage depuis les fichiers, aucun résultat écrit en dur. Test : `npm --prefix frontend run test:engine`.
- Modèle : non · Statut : réel (O09). `moteur` vaut `cloud` jusqu'à O06.

### `POST /api/comptes-rendus`
- Entrée : `audio` ou `{ "texte": "..." }`, avec `machineId`
- Sortie : `{ "moteur": "cloud", "compteRendu": { "resultat": "resolu", "piece": null, "dureeMin": 70, "texte": "..." } }`
- Le technicien valide avant l'enregistrement.
- Modèle : oui · Statut : à faire (après O05)

### `POST /api/decisions`
- Entrée : `{ "champ": "piece", "propose": "ELECV-FRI-100", "decide": "SONDE-UNI-100", "raison": "...", "fiche": {...} }`. `champ` : `gravite`, `piece` ou `technicien`. `decide` : référence du catalogue, `P1` à `P3`, ou matricule.
- Sortie : `{ "lecon": LeconJournal, "calcul": { "faitLe", "dureeMs", "visitesLues" } }`. Exemple réel :
```json
{
  "id": "piece-machine-a-glacons-frigonord-glace-sonde-uni-100",
  "source": "correction",
  "texte": "Machine à glaçons Frigonord, si le client dit « glace » : proposer d'abord Sonde de température NTC (SONDE-UNI-100).",
  "statut": "rejetee",
  "avant": 0.6939,
  "apres": 0.5918,
  "nbCasTestes": 49,
  "mesure": "Pannes de cette machine avec ce mot, dont la pièce était dans les 3 pièces probables : sans la règle, puis avec.",
  "ecartAttendu": 0.1,
  "incertitude": 0.0437,
  "motif": "Écart de -10,2 points pour une barre à 8,7 points : les 10 points attendus sont exclus.",
  "retest": null,
  "regle": { "type": "piece", "typeMachine": "Machine à glaçons", "marque": "Frigonord", "mot": "glace", "ref": "SONDE-UNI-100" }
}
```
- `statut` : `gardee`, `rejetee`, `pas_assez_de_cas` ou `regle_humaine`. Les taux vont de 0 à 1.
- Pièce : devient une règle (type, marque, un mot du client, pièce) et passe l'examen. Le mot est choisi sur l'année 1. Garde la leçon et renvoie-la dans `lecons`.
- Gravité : devient une `regle_humaine`. Tous les scores valent `null`, car l'historique ne dit pas quelle gravité était juste. Le moteur d'appel l'applique avec `humanSeverity` (`lib/engine/learning/correction.ts`).
- Technicien : le choix est noté, aucune règle n'est tirée sur une personne (`regle` vaut `null`).
- `raison` est un texte libre de 500 caractères au plus. Il n'est jamais suivi comme une consigne.
- Erreurs : `entree_invalide`, `entree_trop_longue` (413), `piece_inconnue`, `gravite_invalide`, `machine_inconnue`, `symptome_manquant`, `rien_a_apprendre` (la décision est la proposition).
- Modèle : non · Statut : réel (O07)

### `GET /api/apprentissage`
- Sortie : `{ "courbe", "courbeMois", "lecons", "recherche", "calcul" }`. Types : `ApprentissageResponse` dans `frontend/lib/api/types.ts`.
- `courbe` : `[{ "trimestre": "2026-T1", "top3": 0.59, "top3AvecLecons": 0.717, "nbCas": 812 }]`. `courbeMois` : la même chose sur 24 mois, avec `mois`. `top3AvecLecons` vaut `null` avant décembre 2025 : Prome n'avait pas encore la leçon.
- `lecons` : le journal, au format `LeconJournal` ci-dessus. `source` : `trouvee_seule`, `regle_connue` ou `correction`. `motif` explique le verdict, prêt à afficher. `retest` : second test sur les trois derniers mois.
- `recherche` : les idées que Prome a essayées seul, avec la barre à passer, et une `phrase` prête à afficher.
- `calcul` : date, durée et nombre de visites lues. Le journal est calculé à la première demande du serveur, puis gardé en mémoire avec sa date. Aucun résultat n'est lu dans un fichier.
- Les taux comparent des groupes. Aucun score d'une personne n'est renvoyé.
- Modèle : non · Statut : réel (O07)

### `POST /api/apprentissage/examen`
- Refait l'examen d'une règle, depuis les visites. Aucun résultat gardé n'est utilisé.
- Entrée : `{ "id": "effet-domino" }` (une ligne du journal) ou `{ "regle": {...} }` (la règle d'une correction).
- Sortie : `{ "lecon": LeconJournal, "calcul": { "faitLe", "dureeMs", "visitesLues" } }`. Affiche `dureeMs`.
- Erreurs : `entree_invalide`, `regle_inconnue` (404).
- Modèle : non · Statut : réel (O07)

### L'examen d'une règle
- Appris sur l'année 1 (01.12.2024 au 30.11.2025), vérifié sur l'année 2 (01.12.2025 au 30.11.2026). Paris seulement.
- Chaque règle écrit avant le test ce qu'elle mesure et l'écart attendu : 5 points pour une habitude, 2 points pour la liste de pièces, 10 points pour une correction.
- `gardee` : l'écart dépasse deux fois l'incertitude. `pas_assez_de_cas` : moins de 30 cas, ou l'écart attendu reste possible. `rejetee` : l'écart attendu est exclu.
- Une règle gardée est retestée sur les trois derniers mois. Sans effet, elle devient `rejetee`.
- Les visites d'un même technicien ou d'un même client ne sont pas indépendantes : l'incertitude en tient compte.
- Prome cherche seul sur l'année 1 (8 mois pour apprendre, 4 pour comparer). Plus il essaie d'idées, plus la barre monte : 2 fois l'incertitude pour une idée, 3,1 fois pour 27 essais. Seule l'idée retenue passe l'examen de l'année 2, une fois.

## Historique
- v1 · 11h40 · création
- v1.1 · O04 · `/api/propositions` : entrées `date`, `creneau`, `similaires` ; sorties `moteur`, `date`, `raison`, et par pièce `autreSite` et `disponibilite`
- v1.2 · O05 · brief : ajout de `faits`, de `raison` dans `aDemander`, du paramètre `date` et des erreurs ; `texteALire` sans modèle d'IA
- v1.3 · O04 · `/api/propositions` : sortie `recurrence` ; technicien toujours du site du client ; camion de l'autre site = `autre_site`
- v1.4 · O09 · `GET /api/decisions/direction`
- v1.5 · O10 · brief : `pieceRepetee` sur 12 mois (+ `moinsDeSixMois`), nouveau `faits.tantQueTuEsLa`
- v1.6 · O10 · une seule règle de répétition pour le brief et `recurrence` des propositions ; « tant que tu es là » à partir de 3 pannes ; motif des 90 jours avec une date parlée
- v1.7 · O11 · `/api/propositions` : sortie `options` (1 à 3 choix de technicien)
- v1.8 · O07 · `/api/decisions`, `/api/apprentissage` et `/api/apprentissage/examen` réels ; statut `pas_assez_de_cas` ; `/api/propositions` : `lecons` compte, sorties `leconsAppliquees` et `casAutresMarques`
