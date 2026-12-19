# mac/ · le moteur de Prome sur le Mac

Un petit service web local. Il écoute sur `127.0.0.1` seulement. Aucune API payante, aucune clé.

| Étape | Modèle | Où |
|---|---|---|
| Voix vers texte | `mlx-community/whisper-large-v3-turbo` | `mlx-whisper` |
| Texte vers fiche, texte vers compte rendu | `ministral-3:3b` | Ollama |
| Cas semblables | `bge-m3` et ChromaDB | Ollama, `mac/index/` |

## Installer (une fois)
```bash
uv venv --python 3.12 mac/.venv
uv pip install --python mac/.venv/bin/python -r mac/requirements.txt
mac/.venv/bin/python mac/build_index.py
```
- Il faut aussi `ffmpeg`, et Ollama ouvert avec `ministral-3:3b` et `bge-m3`.
- L'index relit `frontend/lib/data/generated/`. Compte une minute. Git l'ignore.

## Démarrer
```bash
PROME_MAC_SECRET="<32 caractères au moins>" mac/.venv/bin/python mac/app.py
```
- « Prome is ready » : les modèles sont chargés, le service répond.
- `Ctrl+C` arrête le service et rend la mémoire. Ollama reste ouvert.
- L'app a besoin du même secret, plus l'adresse : `PROME_MAC_URL=http://127.0.0.1:8420` en local.

## Routes
Chaque demande porte le secret dans l'en-tête `x-prome-secret`. Sans lui : 401, quelle que soit la route.

| Route | Entrée | Sortie |
|---|---|---|
| `GET /sante` | | `{ "ok": true, "index": true }` |
| `POST /transcription` | l'audio brut, 4 Mo et 2 min au plus | `{ "transcription", "secondes" }` |
| `POST /fiche` | `{ "texte" }`, 2 000 caractères au plus | `{ "client", "type", "marque", "symptome" }` |
| `POST /compte-rendu` | `{ "texte" }`, 2 000 caractères au plus | `{ "resultat", "cause", "texte" }` |
| `POST /cas-semblables` | `{ "symptome", "avant", "type", "marque", "limite" }` | `{ "cas": [{ "id", "date", "machineId", "symptome", "ref", "distance" }] }` |

- `avant` est une date. Aucune visite de ce jour ou d'après n'est lue.
- `ref` et `distance` sont au format de `similaires`, dans `POST /api/propositions`.

## Sécurité
- Le secret est comparé en temps constant. Sans secret assez long, le service ne démarre pas.
- L'audio passe par un fichier temporaire, effacé dès que `ffmpeg` l'a lu. La voix et le texte ne vont jamais dans les journaux.
- `ffmpeg` reçoit seulement des formats reconnus à leurs premiers octets, sans accès au réseau.
- La transcription est une donnée. La réponse du modèle est forcée dans des listes fermées, puis vérifiée ici et dans l'app.

## Tester
```bash
mac/.venv/bin/python -m unittest discover -s mac
```
