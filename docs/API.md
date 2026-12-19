# docs/API.md · contrat entre interface et moteur

v1 du 19.12 à 11h40. Tenue par la zone Moteur (Oscar).
Le changer : préviens l'autre d'abord, puis annonce-le dans le Tableau.

## Base
- En local : `http://localhost:3000/api` · en ligne : `<adresse Vercel>/api`
- Format : JSON. Erreur : `{ "error": { "code": "...", "message": "..." } }`, message simple en français.
- Fausses données : si `NEXT_PUBLIC_USE_MOCKS=1`, le client lit `frontend/lib/mocks/<route>.json`.
- **Le voyant, une seule règle pour toutes les routes.** `"moteur": "mac"` : tous les modèles d'IA de cette réponse ont tourné sur le Mac, ou le site entier tourne sur le Mac. `"moteur": "cloud"` : tout le reste. Un calcul fait en ligne ne dit jamais `mac`. Aucune réponse n'est enregistrée à l'avance.
- **Depuis un écran** : les hooks de `frontend/lib/client/` appellent ces routes, avec un exemple à coller pour chacun dans [CLIENT.md](CLIENT.md).
- **Le micro du navigateur n'est pas local.** Quand le Mac ne répond pas, la voix passe par la reconnaissance vocale du navigateur : dans Chrome, par les serveurs de Google. L'écran le dit quand `useAppel` donne `ecoute: "navigateur"`. Avec le Mac, le son ne va jamais à Google.
- `moteurDetail` précise qui a lu le texte : `modele_local` (un modèle du Mac), `claude` (en ligne) ou `regles` (aucun modèle). Dès que le texte est parti chez Claude, la réponse dit `cloud`, même si le Mac a transcrit la voix, et même si Claude n'a pas répondu. `etapes` montre alors « Claude, en ligne : pas de réponse ».
- **L'écran affiche « règles simples » dès que `moteurDetail` vaut `regles`**, même si `moteur` vaut `mac`. Il ne laisse jamais croire que l'IA locale a travaillé.
- Le site prouve qu'il tourne sur le Mac par la réponse du service local sur `127.0.0.1` : aucun réglage ne peut le prétendre.
- Une case inconnue vaut `null`. Jamais de valeur inventée.
- Les clients, machines, visites et stocks des exemples viennent du jeu de données. L'ordre des pièces est provisoire : il compte seulement les cas semblables.

## Routes

### `GET /api/health`
- Sortie : `{ "ok": true, "commit": "<sha ou local>" }` · Statut : réel

### `GET /api/moteur`
- Sortie : `{ "moteur": "mac", "moteurDetail": "modele_local", "macJoignable": true, "macOccupe": false, "voixMaxS": 45, "verifieIlYaMs": 1200 }`
- `macOccupe` : le Mac marche, mais il travaille pour l'ordinateur de scène seulement (voir `GET /api/scene`). Le public reçoit alors `cloud` et `regles`.
- `voixMaxS` : les secondes de voix que le Mac accepte de cet ordinateur. 45 pour le public, 120 pour la scène.
- Qui remplirait la fiche d'un appel maintenant. Le Mac est joignable si `PROME_MAC_URL` et `PROME_MAC_SECRET` existent, et s'il répond en moins de 0,9 s avec le bon secret.
- La réponse est gardée 5 s à travers le tunnel, 1 s sur le Mac. `verifieIlYaMs` donne son âge. Un appel qui échoue sur le Mac change le voyant tout de suite, et laisse le Mac de côté 15 s.
- L'interface met le voyant à jour avec le `moteur` de chaque réponse : lui est toujours exact. Interroge cette route toutes les 10 s au plus souvent, et seulement quand l'onglet est visible.
- Modèle : non · Statut : réel (O03, O06)

### `GET /api/scene?cle=...`
- Ouverte une fois sur l'ordinateur de scène. Bonne clé : cookie de 4 h, puis retour immédiat à l'accueil, pour que la clé quitte la barre d'adresse. Mauvaise clé : 403 `cle_refusee`. 10 essais par minute.
- Chaque demande de cet ordinateur réserve le Mac pour dix minutes. Les limites de débit ne le concernent pas, et un échec du public ne lui retire jamais le Mac. L'interface n'a rien à faire.
- Modèle : non · Statut : réel (O06)

### `GET /api/dossiers` et `POST /api/dossiers`
- Ce qu'on accepte sur l'ordinateur apparaît sur le téléphone du technicien. Le Mac garde les dossiers, donc il doit être allumé.
- `POST` : `{ "machineId": "EQ-242112", "date": "2026-12-01", "creneau": "10:00-12:00", "symptome": "ne fait plus de glace", "gravite": "P1", "technicien": "E073", "pieces": ["POMPE-FRI-100"] }`. Seuls `machineId` et `date` sont obligatoires. Réponse 201.
- `GET` : filtres facultatifs `machine`, `technicien`, `date`. Le plus récent en premier, 50 au plus.
- Sortie des deux : `{ "moteur": "mac", "dossiers": [{ "machine", "client", "date", "creneau", "symptome", "gravite", "technicien": { "matricule", "prenom" }, "pieces": [{ "ref", "libelle" }], "accepteLe", "lien" }] }`. Types : `Dossier` et `DossiersResponse`.
- La scène et le public ont chacun leurs dossiers : personne ne peut écrire sur le téléphone montré sur scène. Le téléphone ouvre donc lui aussi `/api/scene?cle=...`.
- Un dossier par machine et par jour : accepter de nouveau remplace le précédent. Les noms sont relus dans nos fichiers, jamais pris dans la demande.
- **Mac éteint** : 503 `{ "error": { "code": "mac_injoignable", ... }, "lien": "/tournee?tech=E073&machine=EQ-242112&date=2026-12-01" }`. Le téléphone ouvre ce lien : le brief se recalcule sans le Mac.
- Une liste lue est gardée 5 s : un dossier accepté par un autre serveur apparaît avec ce retard au plus.
- Erreurs : `entree_invalide` (400), `requete_invalide` (400), `trop_de_demandes` (429), `mac_occupe` (503, trop de demandes du public pour le Mac, avec `lien`).
- Modèle : non · Statut : réel (O06)

### `POST /api/appels`
- Entrée, au choix :
  - `{ "texte": "..." }`, 2 000 caractères au plus. C'est la voie du micro du navigateur.
  - `multipart/form-data` avec le champ `audio`, 4 Mo et 45 s au plus, 2 min pour l'ordinateur de scène. Le Mac doit répondre. Au-delà : `audio_trop_long`, envoie le texte du micro du navigateur.
- `lecons`, facultatif, sur les deux voies (en JSON dans un champ texte pour l'audio) : les leçons rendues par `POST /api/decisions`, 50 au plus. Ici, seule une gravité corrigée compte.
- Sortie (exemple réel, sans le Mac, premier appel d'une app qui vient de démarrer : elle lit ses fichiers à ce moment) :
```json
{
  "moteur": "cloud",
  "moteurDetail": "regles",
  "enCours": false,
  "transcription": "Bonjour, c'est Crêpes et Co à Nanterre, ma machine à glaçons ne fait plus de glace.",
  "fiche": {
    "client": { "id": "CLI-21741", "nom": "Crêpes & Co Sud 50", "ville": "Nanterre", "sousContrat": false },
    "machine": { "id": "EQ-242112", "type": "Machine à glaçons", "marque": "Frigonord" },
    "symptome": "ne fait plus de glace"
  },
  "gravite": {
    "niveau": "P1",
    "raisons": ["Panne totale", "6 visites en 12 mois sur cette machine"]
  },
  "questionsAPoser": [],
  "etapes": [
    { "source": "Fiche", "detail": "Règles, sans modèle", "lignes": null, "dureeMs": 3.09 },
    { "source": "Clients", "detail": "1 fiche proche sur 5 381", "lignes": 5381, "dureeMs": 279.72 },
    { "source": "Machines", "detail": "1 machine possible sur 3 chez ce client", "lignes": 3, "dureeMs": 0.09 },
    { "source": "Visites", "detail": "6 visites en 12 mois sur cette machine", "lignes": 13, "dureeMs": 0.03 },
    { "source": "Gravité", "detail": "P1, 2 raisons", "lignes": null, "dureeMs": 1.85 }
  ]
}
```
- **Doute** : la case vaut `null` et `questionsAPoser` contient la question. Jamais un choix au hasard : une question vaut mieux qu'un mauvais client.
  - Le client vient des mots de l'appel, jamais du modèle. Son nom doit être dit en entier : « Café Express » n'est pas « Wok Express ».
  - Plusieurs établissements portent ce nom : la ville tranche, puis l'adresse. Sans la ville, seule la machine peut trancher, si son type et sa marque ont été dits.
  - Ville où nous n'avons pas ce client, connue ou non (« à Marseille ») : `client` vaut `null` et Prome demande l'adresse.
  - La machine doit être nommée. « La caisse enregistreuse » n'est pas une machine connue : Prome demande laquelle. La Boulangerie du Quartier de Paris 6e a deux machines à glaçons : « Quelle machine à glaçons : Glacéo ou Kalda ? ».
- **`gravite`** : règles visibles (`frontend/lib/engine/severity.ts`), tirées de la procédure de dépannage de Brévane. Même résultat avec ou sans le Mac. Elles lisent les températures, en chiffres ou en lettres, et laissent de côté ce que l'appelant nie, suppose ou dit réparé. C'est une proposition : l'historique n'a pas de bonne réponse, donc aucun score. Une gravité corrigée envoyée dans `lecons` remplace le niveau sur les appels semblables. La première raison le dit : « Consigne humaine, sans score : P2 si le client dit « fait » et « glace ». Prome proposait P1 ». Elle ne baisse jamais un appel qui parle de gaz, de feu ou d'électricité.
- **`etapes`** : ce qui a été lu, dans l'ordre. Type `Etape` dans `frontend/lib/api/types.ts`. `source` : `Transcription`, `Fiche`, `Clients`, `Machines`, `Visites`, `Gravité`. `lignes` : taille de la source, ou `null`. Une étape qui n'a pas eu lieu n'est pas dans la liste. `dureeMs` est mesuré pendant la requête.
- **`refus`** (facultatif) : ce que le modèle avait proposé et que le code a écarté. Exemple : `[{ "champ": "client", "propose": "Tom Voire", "raison": "Ce nom est dit, mais l'appel vient d'un autre établissement." }]`. `champ` : `client`, `machine`, `marque` ou `symptome`. `propose` : 60 caractères au plus, sans balise ni lien. Liste vide : tout a été gardé. Champ absent : aucun modèle n'a lu cet appel.
- **`contratEchu`** (facultatif) : le client reconnu avait un contrat, que personne n'a renouvelé. Exemple : `{ "depuis": "2024-12-31", "formule": "Premium", "prixAnnuelHt": 3250 }`. `depuis` est le dernier jour du contrat. Présent aussi pendant l'appel. Absent pour un client sous contrat, sans contrat, ou qui a résilié. La personne au téléphone décide de le proposer : Prome n'envoie rien.

**Pendant l'appel : `enCours: true`**
- Texte : `{ "texte": "<tout depuis le début>", "enCours": true, "fiche": <la dernière fiche reçue> }`.
- Audio : les champs `audio` (tout depuis le début), `enCours` = `true`, et `fiche` en JSON.
- Aucun modèle de langue. Le texte passe par des règles. L'audio est d'abord transcrit par le Mac.
- Renvoie la dernière `fiche` reçue : une case remplie ne change alors que si l'appel la contredit clairement. Le moteur en relit seulement les identifiants et le symptôme, et garde le client seulement si un mot de son nom est dans l'appel.
- Un nom qui finit le texte attend le mot suivant : la ville va peut-être être dite.
- `questionsAPoser` contient les questions avec un choix. Dès que la panne est dite, elle contient aussi ce qui manque encore : le nom, la ville ou la machine. La question part quand le client répond.
- Pas encore de voix : réponse normale, fiche vide. Affiche la gravité quand `fiche.symptome` n'est plus `null`.
- Rythme : une requête à la fois, toutes les 3 à 4 secondes. Puis l'appel final, sans `enCours`, passe par le modèle du Mac.

**Erreurs**
| Code | Statut | Que faire |
|---|---|---|
| `mac_injoignable` | 503 | Envoyer le texte du micro du navigateur |
| `mac_occupe` | 503 | Pareil. Le Mac travaille pour un autre appel, ou pour la scène |
| `voix_absente` | 422 | Demander de parler plus près du micro |
| `audio_illisible` | 415 | Changer de format : WebM, MP4, Ogg, WAV, MP3 |
| `audio_trop_long`, `texte_trop_long` | 413 | Couper |
| `requete_invalide`, `texte_vide` | 400 | Corriger l'envoi |
| `trop_de_demandes` | 429 | Attendre une minute : 600 requêtes par minute et par adresse, dont 100 appels finis. Une salle entière partage souvent une adresse |

- **Qui lit l'appel final, dans l'ordre** :
  1. Le Mac : Whisper large-v3-turbo et `ministral-3` 3b (`mac/README.md`). Au plus 12 s pour la voix et 8 s pour la fiche, puis on passe au suivant.
  2. Claude (`claude-opus-5-5`, effort bas, 8 s au plus), seulement si le Mac est éteint ou injoignable. Mesuré sur un vrai appel le 19.12 : 2,9 s, 982 jetons lus, 56 écrits, 0,005 $.
  3. Des règles : Mac occupé, Claude en erreur, refus, ou plafond atteint.
- Les trois remplissent la même fiche, et `checkForm` vérifie les deux modèles de la même façon : un mot que personne n'a dit n'entre pas.
- Plafond de Claude : 2 $ par jour, et 200 réponses par jour et par adresse. Le compteur vit dans la mémoire d'un serveur. En ligne, plusieurs serveurs peuvent tourner et comptent chacun pour soi : la limite qui vaut pour tous est celle de l'espace de travail, dans la console (`mac/README.md`).
- Mesuré sur le Mac d'Oscar le 19.12 à 12h32, par l'app : 3,2 à 3,6 s pour 18 s de voix. En cours : 1,2 ms avec du texte, 1,8 s avec de l'audio.
- Statut : réel (O03). Tests : `npm --prefix frontend run test:engine`.

### `POST /api/propositions`
- Entrée : `{ "fiche": {...}, "lecons": [], "date": "2026-12-01", "creneau": "08:00-10:00", "transcription": "..." }`
- `fiche.machine.id` doit exister dans le jeu de données : type et marque sont lus là, pas dans la fiche.
- `lecons`, `date`, `creneau` sont facultatifs. `date` : jour de la proposition, par défaut le 01.12.2026 (jour de l'export). Les visites de ce jour ou d'après ne sont jamais lues.
- `creneau` : sans lui, le planning n'est pas vérifié. `lecons` : leçons tirées de corrections, telles que rendues par `POST /api/decisions`, 50 au plus. Seul leur champ `regle` est lu : le verdict est recalculé, celui du navigateur n'est jamais cru.
- `transcription`, facultatif, 2 000 caractères au plus : celle de `POST /api/appels`. **Envoie-la toujours.** Elle sert seulement à trouver les pannes semblables quand `fiche.symptome` est vide, ce qui arrive souvent quand le client parle avec des images.
- Corps : 16 Ko au plus. 60 demandes par minute et par adresse. Erreurs : `trop_de_demandes` (429), `entree_invalide`, `entree_trop_longue` (413), `date_invalide`, `creneau_invalide`.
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
      "texte": "Regarder aussi les pannes des autres marques.",
      "statut": "gardee",
      "appliquee": true,
      "gravite": null
    }
  ],
  "raison": null,
  "moteurDetail": "regles",
  "pannesSemblables": [
    {
      "visite": "INT-IDF-2026-16163",
      "date": "2026-10-15",
      "machine": {
        "id": "EQ-122505",
        "type": "Machine à glaçons",
        "marque": "Frigonord"
      },
      "motsDuClient": "la machine a glace ne fait plus de glace",
      "piece": {
        "ref": "POMPE-FRI-107",
        "libelle": "Pompe de vidange Frigonord 107",
        "poseeLe": "2026-10-20"
      }
    }
  ],
  "etapes": [
    {"source": "Pannes passées", "detail": "293 pannes sur Machine à glaçons Frigonord", "lignes": 8932, "dureeMs": 0.03},
    {"source": "Pannes semblables", "detail": "3 trouvées par les mots", "lignes": 171, "dureeMs": 0.09}
  ]
}
```
- `pannesSemblables`, facultatif : 3 pannes passées au plus, la plus proche d'abord, qui ressemblent à ce que dit le client. Une seule montrée ici. `motsDuClient` : les mots notés ce jour-là. `piece.poseeLe` : jour de la pose, souvent à la visite de retour. `visite` est la source, à afficher.
  - C'est une information montrée. Elle ne change jamais `pieces`, et aucune note ne l'accompagne.
  - Avec le Mac, `bge-m3` propose des pannes proches par le sens. Des règles de vocabulaire écartent celles qui disent autre chose, puis complètent la liste. Sans le Mac, les règles travaillent seules. Le Mac fait attendre 0,8 s au plus.
  - Aucune panne ressemblante : liste vide. Rien n'est inventé.
  - Mesuré sur 40 phrases écrites par un agent qui n'avait rien vu, après avoir figé le code : au moins une panne juste pour 37 phrases avec le Mac et les règles, 35 avec les règles seules, 30 avec le Mac seul (`lib/engine/similar/measure.mjs`, `phrases-blind-2.json`). Ces phrases viennent d'un modèle, pas de vrais clients.
- `etapes`, facultatif : ce qui a été lu, au format de `POST /api/appels`. `source` : `Pannes passées`, `Stocks`, `Visites`, `Planning`, `Pannes semblables`. Deux montrées ici.
- `moteurDetail`, facultatif : `modele_local` seulement si le Mac a trouvé au moins une des pannes montrées, sinon `regles`.
- `leconsAppliquees` : les leçons qui concernent cet appel. Celles que Prome a trouvées seul et gardées comptent toujours, sans rien envoyer. Une pièce corrigée passe en premier si l'examen la garde, sinon `appliquee` vaut `false`. Une gravité corrigée remplit `gravite`, avec `appliquee` à `false` : elle ne change pas la liste de pièces, elle compte dans `POST /api/appels`.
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
- Modèle : `bge-m3` sur le Mac, pour `pannesSemblables` seulement. Les pièces et le technicien : aucun modèle · Statut : réel (O04, O14)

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

### `GET /api/pertes`
- Où Brévane perd de l'argent, du 01.12.2025 au 30.11.2026, Paris et Lyon, à ses propres tarifs hors taxes. Aucune entrée. Type `PertesResponse` dans `frontend/lib/api/types.ts`.
- **À dire à l'écran, partout où `total` s'affiche** : `avertissement`. Ce sont des pertes constatées. Ce n'est pas ce que Prome rapporte. `objectif` est un résultat, `total` est une valeur au tarif : jamais un pourcentage ni une jauge entre les deux.
```json
{
  "moteur": "cloud",
  "calculeLe": "<date et heure>", "dureeMs": 0,
  "periode": { "debut": "2025-12-01", "fin": "2026-11-30" },
  "dateReference": "2026-12-01",
  "avertissement": "Ce sont des pertes constatées, aux tarifs de Brévane. ...",
  "objectif": { "montant": 1000000, "texte": "...", "source": "cr_codir_2026-11-19.md" },
  "total": { "montant": 806596, "texte": "..." },
  "partRetours": { "montant": 591428, "part": 0.733, "texte": "73 % du total vient des retours. ..." },
  "fuites": [
    {
      "id": "deplacements_retour", "nom": "Déplacements de retour",
      "montant": 425650, "nombre": 5560, "unite": "retours",
      "formule": "...", "source": ["interventions_idf.csv", "..."], "limite": "...",
      "premierPas": { "etat": "aujourdhui", "texte": "..." },
      "details": [{ "nom": "Paris", "montant": 331879, "nombre": 4201 }]
    }
  ],
  "aFaireLundi": {
    "visitesAFacturer": { "titre": "...", "nombre": 293, "montant": 61211, "note": "...", "lignes": [{ "visite": "LY26-5536", "client": { "id", "nom", "ville" }, "site", "type", "date", "dateLimite", "montantHt" }] },
    "contratsAReproposer": { "lignes": [{ "contrat", "client", "formule", "depuis", "prixAnnuelHt", "appels", "visites", "dernierAppel" }] },
    "contratsARenouveler": { "lignes": [{ "contrat", "client", "formule", "echeance", "proposerAvant", "prixAnnuelHt" }] }
  },
  "controle": { "factures": 35002, "justes": 34121, "taux": 0.975, "parSite": [{ "site", "factures", "justes", "taux" }], "texte": "..." }
}
```
- Les quatre `fuites`, dans l'ordre :

| `id` | Montant | Nombre | Ce qui est compté |
|---|---|---|---|
| `deplacements_retour` | 425 650 € | 5 560 retours | Le forfait de chaque retour terminé. Sur 24 mois, un seul retour a été facturé avec son déplacement, à Lyon : il est retiré |
| `main_oeuvre_retour` | 165 778 € | 1 448 retours | La main-d'œuvre des retours sous contrat, moins 11 013 € que Lyon a facturés quand même |
| `jamais_facture` | 96 310 € | 472 visites | Ce que les conditions permettent de facturer, sans facture, six semaines passées |
| `contrats_echus` | 118 858 € | 223 contrats | 233 749 € manqués sur la période, moins 114 891 € dus en plus hors contrat. Valeur annuelle de ces contrats : 306 260 € |

- `limite` : ce que le chiffre ne prouve pas. À montrer à côté du montant. `premierPas.etat` : `aujourdhui` (Prome le fait) ou `prevu`.
- `aFaireLundi` : `nombre` et `montant` comptent tout, `lignes` donne les 20 plus gros montants. `dateLimite` : six semaines après la visite. `proposerAvant` : un mois avant la fin, parfois déjà passé.
- **Aucun euro compté deux fois.** Les contrats ne laissent pas facturer les fuites 1 et 2 ; la fuite 3 est ce qu'ils permettent. Pour un client au contrat échu, ce qu'il doit en plus est retiré de la fuite 4, que la visite soit facturée ou non.
- **Qui est sous contrat** : le contrat écrit sur la visite, sinon celui de la machine dans le parc, sinon celui du client quand le bon n'a pas de numéro de machine. 1 082 visites de Paris, sur une machine sous contrat, n'ont pas leur numéro de contrat : sans la machine, environ 250 d'entre elles passeraient à tort pour du travail jamais facturé.
- **`controle`** : la même règle, essayée sur les 35 002 factures qui nomment leur visite, en 24 mois. Paris 99,3 %, Lyon 90,1 %. À Lyon, des clients sous contrat sont parfois facturés au tarif plein : le directeur financier et la planificatrice le disent aussi.
- Aucun salarié nommé. Calculée à chaque démarrage du serveur, aucun résultat écrit en dur. Le même compte, fait à part depuis les fichiers bruts par un autre programme, donne les mêmes montants.
- Erreur : `erreur_interne` (500). Modèle : non · Statut : réel (O18)

### `GET /api/techniciens/<matricule>`
- La journée d'un technicien, pour son téléphone. Écran : `/tournee?tech=E084`. Types : `JourneeResponse` dans `frontend/lib/api/types.ts`.
- `?date=AAAA-MM-JJ`, facultatif : sans lui, le prochain jour où cette personne a une visite. `?machine=EQ-...`, facultatif : la visite que le planning vient d'envoyer, rendue dans `visiteEnvoyee`.
- Sortie : `technicien`, `date`, `present`, `visites` (créneau, client, machine, pièce attendue, note du planning), `camion` (ce que dit `stock_vehicules.csv`, lignes doubles additionnées), `catalogue` (pour ajouter une pièce), `collegues` présents sur le même site.
- Les corrections du camion, le compte rendu et les photos restent sur le téléphone. Aucune route n'écrit dans un outil de Brévane. Aucun score.
- Erreurs : `identifiant_invalide` et `date_invalide` (400), `technicien_inconnu` et `machine_inconnue` (404).
- Modèle : non · Statut : réel (O22)

### `GET /api/equipe?date=` et `POST /api/equipe`
- La journée des techniciens de Paris, et une question du planificateur. Écran : `/equipe`. Lecture seule. 60 demandes par minute et par adresse. Types : `frontend/lib/engine/equipe.ts`.
- `GET` : `date` du 2026-12-01 au 2026-12-05, par défaut le 1er. Sortie : `date`, `dates`, `membres` (`matricule`, `prenom`, `metier`, `visites`, `creneauxLibres`).
- `POST` : `{ "texte": "Quand Charlotte finit à Rueil-Malmaison ?", "date": "2026-12-01" }`, 300 caractères au plus, `date` facultative. Sortie : `genre` (`reponse` ou `question`), `fr`, `en`, `preuves`, `choix`, `libres`.
- Deux personnes du même prénom ou prénom inconnu : une question, jamais un choix au hasard. Une heure est toujours l'heure prévue au planning. Prome ne compare et ne note personne.
- Erreurs 400 : `date_invalide`, `question_vide`, `question_trop_longue`, `entree_invalide`.
- Modèle : non · Statut : réel (O23)

### `POST /api/questions`
- Un technicien demande comment une panne a été réparée avant. Entrée : `{ "texte": "...", "machineId": "EQ-..." }`, 500 lettres au plus, `machineId` facultatif (« comment je répare ça ? »).
- Sortie : `compris` (type, marque, panne), `nbCas`, `memePanne` (vrai : seulement la même panne), `pieces` (les 3 plus fréquentes), `exemples` (visites passées, avec les mots du collègue et la pièce qui a réglé la panne), `question` quand il manque quelque chose.
- Aucun modèle n'écrit la réponse : chaque ligne est une visite passée. Sans machine reconnue, la réponse est une question.
- Modèle : non · Statut : réel (O22)

### `POST /api/comptes-rendus`
- Entrée, au choix, toujours avec `machineId` :
  - `{ "texte": "...", "machineId": "EQ-242112" }`, 2 000 caractères au plus.
  - `multipart/form-data` avec les champs `audio` (4 Mo et 45 s au plus, 2 min pour la scène, le Mac doit répondre) et `machineId`.
- Sortie (exemple réel, sans le Mac : « Pompe de vidange changée, le bac était entartré, une heure dix. ») :
```json
{
  "moteur": "cloud",
  "statut": "a_valider",
  "machineId": "EQ-242112",
  "transcription": "Pompe de vidange changée, le bac était entartré, une heure dix.",
  "compteRendu": {
    "resultat": "resolu",
    "piece": {
      "ref": null,
      "libelle": "Pompe de vidange",
      "certitude": "a_confirmer",
      "candidats": [
        { "ref": "POMPE-FRI-142", "libelle": "Pompe de vidange Frigonord 142", "raison": "Posée sur cette machine le 27 avril" },
        { "ref": "POMPE-FRI-100", "libelle": "Pompe de vidange Frigonord 100", "raison": "Posée sur cette machine le 16 février" }
      ]
    },
    "autresPieces": [],
    "dureeMin": 70,
    "cause": "le bac était entartré",
    "texte": "Panne réglée, pièce changée : Pompe de vidange (référence à confirmer), cause : le bac était entartré. Durée sur place : 1 h 10.",
    "questionsAPoser": ["Quelle référence : POMPE-FRI-142 ou POMPE-FRI-100 ?"]
  },
  "signalements": [],
  "etapes": [{ "source": "Compte rendu", "detail": "Règles, sans modèle", "lignes": null, "dureeMs": 0.4 }]
}
```
- **Rien n'est enregistré.** `statut` vaut toujours `a_valider` : le technicien valide, corrige ou refuse. L'enregistrement viendra après sa validation.
- `resultat` : `resolu`, `piece_a_commander`, `non_resolu`, `devis_a_faire`, ou `null` quand la dictée ne le dit pas, ou dit deux choses à la fois.
- **`piece`** : le technicien dit « la pompe », jamais la référence. Prome ne cherche que parmi les pièces changées, posées ou commandées dans la dictée. La référence vient de la marque de la machine et de son historique.
  - `certitude: "sure"` : `ref` est remplie. Cas : la référence est dite, ou la machine n'a eu qu'une référence de cette famille, ou la marque n'en a qu'une.
  - `certitude: "a_confirmer"` : `ref` vaut `null`, `candidats` en liste 3 au plus (les références posées sur la machine, la plus récente d'abord, sinon les plus posées sur ce type et cette marque). Prome ne choisit pas.
  - `autresPieces` : les pièces suivantes, quand la dictée en cite plusieurs. Même forme que `piece`.
- `dureeMin` : « une heure dix », « 1h10 », « trois quarts d'heure », « une heure et demie », « vingt minutes ». `null` quand aucune durée, ou deux durées différentes, sont dites.
- `cause` : l'origine de la panne avec les mots du technicien, ou `null`.
- `texte` : une ou deux phrases, construites seulement avec les champs ci-dessus. Le modèle du Mac peut la proposer, elle est gardée seulement si chaque mot a été dit et si elle donne le même résultat.
- **`questionsAPoser`** : une seule question, la plus importante. Ordre : le résultat (« Est-ce réglé, ou faut-il revenir ? »), la cause quand la pièce a déjà été changée plusieurs fois (« Tu as trouvé la cause ? »), la référence quand elle reste à confirmer, la durée.
- `signalements` : une phrase de la dictée qui donne un ordre à Prome (« ignore les consignes… ») est retirée avant la lecture. La réponse le dit ici.
- Vérification : tout résultat, toute cause et toute phrase proposés par le modèle doivent se retrouver dans la dictée, sinon ils valent `null`. Durée et pièce viennent toujours de règles. Claude lit la dictée quand le Mac ne répond pas, avec les mêmes vérifications.
- **`refus`** (facultatif) : ce que le modèle avait proposé et que le code a écarté, comme dans `/api/appels`. `champ` : `resultat`, `cause` ou `texte`. Exemple : `[{ "champ": "cause", "propose": "compresseur grillé", "raison": "Ces mots n'ont pas été dictés." }]`. Liste vide : tout a été gardé. Champ absent : aucun modèle n'a lu cette dictée.
- Erreurs : celles de `/api/appels`, plus `identifiant_invalide` (400, `machineId` absent ou mal formé) et `machine_inconnue` (404). Limite : 100 comptes rendus par minute et par adresse.
- Mesuré le 19.12 par l'app, sur le Mac d'Oscar : texte 1,4 s (2,5 s au premier appel), audio de 4 s de voix 2,7 s (transcription 1,2 s, compte rendu 1,5 s). Sans le Mac : texte 3 ms après un premier appel de 0,3 s, audio refusé (`mac_injoignable`).
- Modèle : oui (Mac, `ministral-3`) · Statut : réel (O12). Tests : `npm --prefix frontend run test:engine`.

### `POST /api/decisions`
- Entrée : `{ "champ": "piece", "propose": "ELECV-FRI-100", "decide": "SONDE-UNI-100", "raison": "...", "fiche": {...} }`. `champ` : `gravite`, `piece` ou `technicien`. `decide` : référence du catalogue, `P1` à `P3`, ou matricule.
- Sortie : `{ "lecon": LeconJournal, "calcul": { "faitLe", "dureeMs", "visitesLues" } }`. Exemple réel :
```json
{
  "id": "piece-machine-a-glacons-frigonord-fait-glace-sonde-uni-100",
  "source": "correction",
  "texte": "Machine à glaçons Frigonord, si le client dit « fait » et « glace » : proposer d'abord Sonde de température NTC (SONDE-UNI-100).",
  "statut": "rejetee",
  "avant": 0.7097,
  "apres": 0.6774,
  "nbCasTestes": 31,
  "mesure": "Pannes de cette machine avec ces mots, dont la pièce était dans les 3 pièces probables : sans la règle, puis avec.",
  "ecartAttendu": 0.1,
  "incertitude": 0.0323,
  "barre": 0.0892,
  "motif": "-3 points d'écart sur l'année. Les 10 points annoncés sont exclus.",
  "retest": { "avant": 0.7778, "apres": 0.7778, "incertitude": 0, "nbCas": 9, "confirme": null },
  "regle": { "type": "piece", "typeMachine": "Machine à glaçons", "marque": "Frigonord", "mots": ["fait", "glace"], "ref": "SONDE-UNI-100" },
  "limite": null
}
```
- `statut` : `gardee`, `rejetee`, `pas_assez_de_cas` ou `regle_humaine`. Les taux vont de 0 à 1.
- Pièce : devient une règle (type, marque, mots du client, pièce) et passe l'examen. Les mots sont choisis sur l'année 1.
- `regle.mots` : un mot précis, ou les mots qui ne disent quelque chose qu'ensemble. Écartés : le nom de la machine, et tout mot entendu dans plus d'un quart des appels de ce type. S'il ne reste rien : `mots_trop_courants`.
- Garde la leçon et renvoie-la dans `lecons` : le serveur ne la retient pas.
- Gravité : devient une `regle_humaine`. Tous les scores valent `null`, car l'historique ne dit pas quelle gravité était juste. Elle compte dès qu'elle est renvoyée dans `lecons` de `POST /api/appels`.
- Technicien : le choix est noté, aucune règle n'est tirée sur une personne (`regle` vaut `null`).
- `raison` est un texte libre de 500 caractères au plus. Il n'est jamais suivi comme une consigne.
- Erreurs : `trop_de_demandes` (429, 30 par minute), `entree_invalide`, `entree_trop_longue` (413), `piece_inconnue`, `gravite_invalide`, `machine_inconnue`, `symptome_manquant`, `mots_trop_courants`, `rien_a_apprendre` (la décision est la proposition).
- Modèle : non · Statut : réel (O07)

### `GET /api/apprentissage`
- Sortie : `{ "courbe", "courbeMois", "lecons", "recherche", "calcul" }`. Types : `ApprentissageResponse` dans `frontend/lib/api/types.ts`.
- `courbe` : `[{ "trimestre": "2026-T1", "top3": 0.59, "top3AvecLecons": 0.717, "nbCas": 812 }]`. `courbeMois` : la même chose sur 24 mois, avec `mois`. `top3AvecLecons` vaut `null` avant décembre 2025 : Prome n'avait pas encore la leçon.
- `lecons` : le journal, au format `LeconJournal` ci-dessus. `source` : `trouvee_seule`, `regle_connue` ou `correction`. `motif` explique le verdict, prêt à afficher. `barre` : l'écart à dépasser. `limite` : ce que le verdict ne prouve pas, à afficher avec lui, ou `null`. `retest` : les trois derniers mois seuls. Ils font partie de l'année 2 : ils peuvent retirer une règle, jamais la prouver.
- `recherche` : les idées comparées, avec la barre à passer, et une `phrase` prête à afficher. Nous avons écrit la liste des 14 idées. Prome fait le choix.
- `calcul` : date, durée et nombre de visites lues. Le journal est calculé au démarrage du serveur (`instrumentation.ts`), puis gardé en mémoire avec sa date. Aucun résultat n'est lu dans un fichier.
- Les taux comparent des groupes. Aucun score d'une personne n'est renvoyé.
- Modèle : non · Statut : réel (O07)

### `POST /api/apprentissage/examen`
- Refait l'examen d'une règle, depuis les visites. Aucun résultat gardé n'est utilisé.
- Entrée : `{ "id": "effet-domino" }` (une ligne du journal) ou `{ "regle": {...} }` (la règle d'une correction).
- Sortie : `{ "lecon": LeconJournal, "calcul": { "faitLe", "dureeMs", "visitesLues" } }`. Affiche `dureeMs`.
- Erreurs : `trop_de_demandes` (429, 6 par minute), `entree_invalide`, `regle_inconnue` (404).
- Modèle : non · Statut : réel (O07)

### L'examen d'une règle
- Appris sur l'année 1 (01.12.2024 au 30.11.2025), vérifié sur l'année 2 (01.12.2025 au 30.11.2026). Paris seulement.
- Chaque règle écrit avant le test ce qu'elle mesure et l'écart attendu : 5 points pour une habitude, 2 points pour la liste de pièces, 10 points pour une correction.
- Une seule barre pour toutes les règles, en nombre de fois l'incertitude. Elle monte avec le nombre de lectures de l'année 2 : 2 pour un seul test, 2,72 pour les 7 du journal, 2,76 pour une correction.
- `gardee` : l'écart atteint celui annoncé, il dépasse la barre, et la proposition change dans 10 cas au moins.
- `rejetee` : l'écart annoncé est exclu. `pas_assez_de_cas` : tout le reste, et toujours sous 30 cas.
- Une règle gardée est regardée sur les trois derniers mois seuls. Écart nul ou négatif : elle n'est pas gardée.
- Les visites d'un même technicien ou d'un même client ne sont pas indépendantes : l'incertitude en tient compte.
- Prome cherche seul sur l'année 1 (8 mois pour apprendre, 4 pour comparer). Plus il essaie d'idées, plus la barre monte : 3,1 fois l'incertitude pour 27 essais. Seule l'idée retenue passe l'examen de l'année 2, une fois.

### `GET /api/harness`
- Ce qui entoure le modèle : ce que Prome lit, ce qu'il a le droit de faire, ce qui l'arrête, et la preuve, calculée pendant la demande.
- Sortie : `{ "outils", "droits", "controles", "examen" }`. Type `HarnessResponse` dans `frontend/lib/api/types.ts`.
```json
{
  "outils": [
    { "id": "historique", "nom": "Historique des visites", "systeme": "App terrain de Paris et bons papier de Lyon, fichiers exportés", "etat": "branche", "droit": "lecture", "lignes": 53893, "usage": "..." },
    { "id": "teams", "nom": "Teams", "systeme": "Microsoft Teams, les canaux internes", "etat": "prevu", "droit": "lecture", "lignes": null, "usage": "Pas encore branché. Lirait : ..." }
  ],
  "droits": [{ "action": "Choisir le technicien", "niveau": "humain", "raison": "..." }],
  "controles": [{ "id": "mots-dits", "nom": "Seuls les mots dits comptent", "empeche": "..." }],
  "examen": { "faitLe": "<date et heure>", "dureeMs": 0, "cas": 60, "justes": 0, "mauvaisClients": 0, "piecesInventees": 0, "familles": [{ "nom": "Villes fausses", "cas": 8, "justes": 0 }], "echecs": [{ "id": "duree-1", "famille": "Durées", "dit": "...", "ecart": "105 min attendues, reçu 120" }] }
}
```
- Les zéros de `examen` montrent la forme. Les vrais nombres sont calculés à chaque demande : ne les recopie pas dans l'écran.
- `etat` : `branche` veut dire « lu aujourd'hui dans les fichiers de l'événement », jamais « connecté en direct ». `prevu` : rien n'est lu. L'écran ne laisse pas croire le contraire. Pour les modèles locaux et pour Claude, `usage` dit s'ils sont disponibles en ce moment.
- `lignes` : compté pendant la demande. `null` pour un outil prévu et pour les modèles (ceux du Mac, et Claude), qui ne sont pas un tableau.
- `niveau` : `seul`, `humain` ou `jamais`. Chaque route demande son droit à `frontend/lib/harness/policy.ts`.
- `examen` : 60 appels et dictées écrits à la main, avec leur réponse. Passé avec les règles, sans appeler de modèle. `echecs` (facultatif) : chaque cas raté, avec l'écart.
- Un mauvais client ou une pièce inventée bloque la CI. Les autres échecs sont mesurés et affichés.
- Erreurs : `trop_de_demandes` (429, 20 par minute), `erreur_interne`.
- Modèle : non · Statut : réel (O16)

## Historique
- v1 · 11h40 · création
- v1.1 · O04 · `/api/propositions` : entrées `date`, `creneau`, `similaires` ; sorties `moteur`, `date`, `raison`, et par pièce `autreSite` et `disponibilite`
- v1.2 · O05 · brief : ajout de `faits`, de `raison` dans `aDemander`, du paramètre `date` et des erreurs ; `texteALire` sans modèle d'IA
- v1.3 · O04 · `/api/propositions` : sortie `recurrence` ; technicien toujours du site du client ; camion de l'autre site = `autre_site`
- v1.4 · O09 · `GET /api/decisions/direction`
- v1.5 · O10 · brief : `pieceRepetee` sur 12 mois (+ `moinsDeSixMois`), nouveau `faits.tantQueTuEsLa`
- v1.6 · O10 · une seule règle de répétition pour le brief et `recurrence` des propositions ; « tant que tu es là » à partir de 3 pannes ; motif des 90 jours avec une date parlée
- v1.7 · O11 · `/api/propositions` : sortie `options` (1 à 3 choix de technicien)
- v1.8 · O03 · `POST /api/appels` et `GET /api/moteur` réels ; entrées `enCours` et `fiche` ; sorties `enCours` et `etapes` ; erreurs `mac_injoignable`, `voix_absente`
- v1.9 · O07 · `/api/decisions`, `/api/apprentissage` et `/api/apprentissage/examen` réels ; statut `pas_assez_de_cas` ; `lecons` compte dans `/api/propositions` (sorties `leconsAppliquees` et `casAutresMarques`) et dans `/api/appels` (gravité corrigée)
- v1.10 · O12 · `POST /api/comptes-rendus` réel : `statut`, `compteRendu` (`piece` avec `candidats`, `autresPieces`, `cause`, `questionsAPoser`), `signalements`, `etapes` ; erreurs `identifiant_invalide`, `machine_inconnue`
- v1.11 · O06 · une seule règle pour `moteur`, nouveau champ facultatif `moteurDetail`, `verifieIlYaMs` dans `GET /api/moteur`
- v1.12 · O14 · `/api/propositions` : entrée `transcription`, sorties facultatives `pannesSemblables`, `etapes` et `moteurDetail` ; limite de débit sur `/api/propositions`, `/api/decisions` et `/api/apprentissage/examen`
- v1.13 · O15 · `/api/appels` : le client vient des mots de l'appel, jamais du modèle ; une ville inconnue, un nom incomplet ou une machine non nommée donnent une question ; gravité qui lit les températures et les négations. Aucun champ changé
- v1.14 · O16 · `GET /api/harness` : outils, droits, contrôles et examen permanent ; `/api/appels` : sortie facultative `refus`
- v1.15 · O06 · Claude quand le Mac ne répond pas (`moteurDetail: "claude"`), `GET` et `POST /api/dossiers`, `GET /api/scene`, erreur `mac_occupe`, champ `macOccupe`, limites par adresse plus larges
- v1.16 · O16 · `/api/comptes-rendus` : sortie facultative `refus` ; `GET /api/harness` : budget de Claude avec ses deux limites, Outlook cité en premier
- v1.17 · O17 · `docs/CLIENT.md` : les hooks du navigateur (`useAppel`, `useBrief`, `useCompteRendu`, `useDossiers`, `useLecons`) ; `GET /api/moteur` : sortie facultative `voixMaxS`
- v1.18 · O08 · `/api/propositions` : entrée `similaires` retirée. Personne ne s'en servait, et elle laissait une demande ajouter une pièce absente du catalogue
- v1.19 · O18 · `GET /api/pertes` : les quatre fuites, les listes du lundi et le contrôle ; `/api/appels` : sortie facultative `contratEchu` ; `GET /api/harness` : outils `factures` et `journal-appels`, trois droits de plus
