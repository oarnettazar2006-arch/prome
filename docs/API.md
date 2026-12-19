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
- Entrée : `{ "fiche": {...}, "lecons": [] }`
- Sortie :
```json
{
  "pieces": [
    {
      "ref": "ELECV-GLA-100",
      "libelle": "Électrovanne d'arrivée d'eau Glacéo 100",
      "casSemblables": 51,
      "magasin": {
        "site": "Gennevilliers",
        "quantite": 0
      },
      "camions": []
    },
    {
      "ref": "POMPE-GLA-100",
      "libelle": "Pompe de vidange Glacéo 100",
      "casSemblables": 31,
      "magasin": {
        "site": "Gennevilliers",
        "quantite": 12
      },
      "camions": []
    },
    {
      "ref": "REGUL-GLA-100",
      "libelle": "Régulateur électronique / carte de commande Glacéo 100",
      "casSemblables": 12,
      "magasin": {
        "site": "Gennevilliers",
        "quantite": 0
      },
      "camions": []
    }
  ],
  "technicien": {
    "matricule": "E091",
    "prenom": "Sarah",
    "raisons": [
      "Présente ce jour",
      "Frigoriste"
    ]
  },
  "casSemblables": 127
}
```
- Modèle : non · Statut : à faire (O04)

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
    "pieceRepetee": null,
    "panneNonReglee": null,
    "sousContrat": false
  },
  "aDemander": null,
  "texteALire": "Dix visites en un an sur cette machine, huit techniciens différents. Le 26 novembre, Océane a changé l'électrovanne d'arrivée d'eau. Avant, on avait changé la même pièce le 15 mai. Le client n'a pas de contrat de maintenance."
}
```
- Paramètre facultatif `?date=AAAA-MM-JJ` (défaut `2026-12-01`, jour de l'export). Le brief d'un jour ne lit jamais une visite de ce jour ou d'après.
- `nbVisites`, `nbTechniciens` : toutes les visites avant la date (le dataset commence le 01.12.2024). `faits.nbVisites12Mois` et `faits.nbTechniciens12Mois` : les 12 derniers mois, ceux que le texte dit.
- `visites` : les 3 dernières, la plus récente en dernier, chacune avec sa source. Technicien = prénom.
- `faits` : `piecesChangees` (nom courant, jamais la référence), `pieceRepetee` (même pièce changée au moins 2 fois en moins de 6 mois, ou `null`), `panneNonReglee` (date, ou `null`), `sousContrat`.
- `aDemander` : `null`, ou une seule demande `{ "champ", "phrase", "raison" }`. Ordre : charge de gaz absente sur une machine qui a un fluide (`charge_kg`), date de mise en service absente (`mise_en_service`), pièce répétée sans cause connue (`cause_panne`). `machine_id` sert quand la machine n'est pas retrouvée (`briefMachineInconnue`).
- `texteALire` : français parlé, 60 mots au plus, se termine par la phrase de `aDemander`. Pas de prénom hors collègues, pas de reproche, pas de score.
- Erreurs : `identifiant_invalide` (400), `date_invalide` (400), `machine_inconnue` (404).
- Pas de `moteur` dans la réponse : aucun modèle d'IA. Le texte est construit à partir des faits, donc il ne peut rien inventer et marche aussi sans le Mac.
- Modèle : non · Statut : fait (O05)

### `POST /api/comptes-rendus`
- Entrée : `audio` ou `{ "texte": "..." }`, avec `machineId`
- Sortie : `{ "moteur": "cloud", "compteRendu": { "resultat": "resolu", "piece": null, "dureeMin": 70, "texte": "..." } }`
- Le technicien valide avant l'enregistrement.
- Modèle : oui · Statut : à faire (après O05)

### `POST /api/decisions`
- Entrée : `{ "champ": "piece", "propose": "...", "decide": "...", "raison": "...", "fiche": {...} }`. `champ` : `gravite`, `piece` ou `technicien`.
- Sortie : `{ "lecon": { "texte": "...", "statut": "gardee", "avant": null, "apres": null, "nbCasTestes": null } }`. `statut` : `gardee`, `rejetee` ou `regle_humaine`.
- Une pièce se teste sur l'historique : `avant` et `apres` sont mesurés. Une gravité devient une `regle_humaine`, sans score : l'historique n'a pas de bonne réponse.
- Modèle : oui, pour écrire la leçon · Statut : à faire (O07)

### `GET /api/apprentissage`
- Sortie : `{ "courbe": [{ "trimestre": "2024-T4", "top3": 0.21, "nbCas": 263 }], "lecons": [] }`
- Modèle : non · Statut : à faire (O07)

## Historique
- v1 · 11h40 · création
- v1.1 · O05 · brief : ajout de `faits`, de `raison` dans `aDemander`, du paramètre `date` et des erreurs ; `texteALire` sans modèle d'IA
