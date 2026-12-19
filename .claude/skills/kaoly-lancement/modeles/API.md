# docs/API.md · contrat entre interface et moteur

v1 écrite à l'étape 3 de `kaoly-lancement`. Tenue par la zone Moteur (Oscar).
Le changer : préviens l'autre d'abord, puis annonce-le dans le Tableau.

## Base
- En local : `http://localhost:3000/api` · en ligne : `<url>/api`
- Format : JSON. Erreur : `{ "error": { "code": "...", "message": "..." } }` (message simple, jamais de trace).
- Mocks : si `NEXT_PUBLIC_USE_MOCKS=1`, le client lit `frontend/lib/mocks/<route>.json`.
- Routes qui appellent un modèle : limite de débit et taille d'entrée bornée (fiche 10 de `kaoly`). Réponse en flux si plus de 10 s.

## Routes

### `GET /api/health`
- Sortie : `{ "ok": true, "commit": "<sha ou local>" }`
- Statut : réel

### `<MÉTHODE> /api/<ressource>`
- Entrée :
- Sortie, avec un exemple réel tiré du dataset :
- Erreurs :
- Appelle un modèle : oui ou non (lequel)
- Statut : simulé ou réel

## Historique
- v1 · sam. <heure> · création
