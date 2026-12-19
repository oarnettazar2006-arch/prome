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
  "aDemander": null,
  "texteALire": "Dix visites en un an sur cette machine, par huit techniciens. Le 26 novembre, Océane a changé l'électrovanne d'arrivée d'eau."
}
```
- `visites` : les plus récentes en dernier, chacune avec sa source.
- `aDemander` : `null`, ou une seule demande, par exemple `{ "champ": "charge_kg", "phrase": "Prends la plaque en photo." }`
- Modèle : oui, pour `texteALire`, seulement à partir des faits ci-dessus · Statut : à faire (O05)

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
