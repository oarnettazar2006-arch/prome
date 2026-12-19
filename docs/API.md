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
- `creneau` : sans lui, le planning n'est pas vérifié. `similaires` : cas proches venus d'un moteur de recherche (référence de pièce, distance cosinus), 100 au plus, combinés au calcul simple. `lecons` est accepté, pas encore appliqué (O07).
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
  "raison": null
}
```
- La liste `pieces` en donne 3 (une seule montrée ici). `casSemblables` d'une pièce : cas passés de ce type et de cette marque où elle a servi. `casSemblables` en bas : tous les cas passés de ce type et de cette marque.
- `magasin` : magasin du site du client. `autreSite` : magasin de l'autre site. `camions` : camions des techniciens présents ce jour, 3 au plus.
- `disponibilite.statut` : `magasin`, `camion`, `autre_site` ou `indisponible` (introuvable partout : à commander).
- Machine inconnue ou sans cas passé : `pieces` vide, `technicien` `null`, `raison` explique. Rien n'est inventé.
- `technicien` ne contient jamais de score ni de taux de réussite. Règles, dans l'ordre : même site, présent, libre sur le créneau, pièce probable à bord, niveau senior ou confirmé si la panne revient (dépannage terminé sur la machine dans les 90 jours).
- Qualité mesurée : bonne pièce dans les 3 propositions 59,9 % sur 2 137 dépannages de Paris (appris avant le 01.06.2026, testés ensuite), `npm --prefix frontend run test:engine`.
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
- Entrée : `{ "champ": "piece", "propose": "...", "decide": "...", "raison": "...", "fiche": {...} }`. `champ` : `gravite`, `piece` ou `technicien`.
- Sortie : `{ "lecon": { "texte": "...", "statut": "gardee", "avant": null, "apres": null, "nbCasTestes": null } }`. `statut` : `gardee`, `rejetee` ou `regle_humaine`.
- Une pièce se teste sur l'historique : `avant` et `apres` sont mesurés. Une gravité devient une `regle_humaine`, sans score : l'historique n'a pas de bonne réponse.
- Modèle : oui, pour écrire la leçon · Statut : à faire (O07)

### `GET /api/apprentissage`
- Sortie : `{ "courbe": [{ "trimestre": "2024-T4", "top3": 0.21, "nbCas": 263 }], "lecons": [] }`
- Modèle : non · Statut : à faire (O07)

## Historique
- v1 · 11h40 · création
- v1.1 · O04 · `/api/propositions` : entrées `date`, `creneau`, `similaires` ; sorties `moteur`, `date`, `raison`, et par pièce `autreSite` et `disponibilite`
- v1.2 · O09 · `GET /api/decisions/direction`
