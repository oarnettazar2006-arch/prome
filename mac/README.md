# mac/ · le moteur de Prome sur le Mac

Un petit service web local. Il écoute sur `127.0.0.1` seulement. Aucune API payante, aucune clé de modèle.

| Étape | Modèle | Où |
|---|---|---|
| Voix vers texte | `mlx-community/whisper-large-v3-turbo` | `mlx-whisper` |
| Texte vers fiche, dictée vers compte rendu | `ministral-3:3b` | Ollama |
| Cas semblables | `bge-m3` et ChromaDB | Ollama, `mac/index/` |

## Installer (une fois)
```bash
uv venv --python 3.12 mac/.venv
uv pip install --python mac/.venv/bin/python -r mac/requirements.txt
mac/.venv/bin/python mac/build_index.py
```
- Il faut aussi `ffmpeg`, `ngrok` avec un compte relié, et Ollama avec `ministral-3:3b` et `bge-m3`.
- L'index relit `frontend/lib/data/generated/`. Compte une minute. Git l'ignore.

## Démarrer
```bash
mac/demarrer.sh
```
- Cette commande charge les modèles, ouvre le tunnel, empêche la mise en veille et affiche l'état en grosses lettres.
- « PRET » en vert : un essai complet à travers le tunnel vient de réussir. « PANNE » : la raison est écrite dessous.
- `Ctrl+C` arrête tout et ferme le tunnel. Ollama reste ouvert. Le site en ligne continue sans le Mac.
- Au premier lancement, elle crée deux secrets dans `frontend/.env.local`, sans les afficher.

À poser sur Vercel, une fois, puis redéployer :

| Nom | Valeur |
|---|---|
| `PROME_MAC_URL` | l'adresse du tunnel, affichée à l'écran. Elle ne change pas d'un lancement à l'autre |
| `PROME_MAC_SECRET` | `mac/demarrer.sh --copier secret`, puis coller |
| `PROME_SCENE_KEY` | `mac/demarrer.sh --copier cle`, puis coller |
| `ANTHROPIC_API_KEY` | la clé du secours en ligne, avec une limite de dépense dans la console |

## Avant de monter sur scène
1. Sur le Mac, branché et capot ouvert : `mac/demarrer.sh`, et attends « PRET ».
2. `mac/demarrer.sh --copier lien`, puis ouvre ce lien sur l'ordinateur de scène et sur le téléphone du technicien, écran non projeté. Il mène à l'accueil. Il vaut 4 h : ouvre-le dans l'heure qui précède.
3. Sur cet ordinateur, passe un appel d'essai : le voyant dit « Mac ». L'écran du Mac affiche « Réservé à l'ordinateur de scène ».
4. Garde la page de Prome ouverte. Une minute sans aucune demande de cet ordinateur, et le Mac revient au public.

Pendant ce temps, le public garde un site qui marche : ses appels passent par les règles simples, et son voyant le dit.

## Sans Internet
L'ordinateur de scène parle au Mac par un réseau local. Le site tourne alors sur le Mac lui-même.
```bash
NEXT_PUBLIC_USE_MOCKS=0 npm --prefix frontend run build
mac/demarrer.sh --sans-internet
```
1. Relie les deux ordinateurs : câble réseau, ou le Wi-Fi du Mac (Réglages, Général, Partage, Partage Internet). Le Wi-Fi d'une école bloque souvent les ordinateurs entre eux.
2. Sur l'ordinateur de scène, ouvre dans Chrome l'adresse `https://...:3443` affichée par le Mac.
3. Chrome prévient que le certificat est inconnu : « Paramètres avancés », puis « Continuer ». C'est le certificat de ce Mac. Sans `https`, aucun navigateur n'ouvre le micro.
4. Coupe Internet sur le Mac, puis passe un appel d'essai.

Le téléphone du technicien fait les étapes 2 et 3 lui aussi. Dans ce mode, Claude est coupé : en cas de panne des modèles, les règles répondent.

**Ce qui est prouvé** (19.12, sur le Mac d'Oscar) : toute sortie réseau bloquée par le système, la scène entière passe par l'adresse Wi-Fi du Mac, et un Chrome à part ouvre le micro après l'étape 3.
**Ce qui ne l'est pas** : le même essai avec deux ordinateurs. Tant qu'il n'est pas fait, on ne dit pas « aucune donnée ne sort ».

## Routes
Chaque demande porte le secret dans l'en-tête `x-prome-secret`. Sans lui : 401, quelle que soit la route.

| Route | Entrée | Sortie |
|---|---|---|
| `GET /sante` | | `{ "ok": true, "occupe": false, "index": true }` |
| `POST /transcription` | l'audio brut, 4 Mo et 2 min au plus | `{ "transcription", "secondes" }` |
| `POST /fiche` | `{ "texte" }`, 2 000 caractères au plus | `{ "client", "type", "marque", "symptome" }` |
| `POST /compte-rendu` | `{ "texte" }`, 2 000 caractères au plus | `{ "resultat", "cause", "texte" }` (`mac/report.py`) |
| `POST /cas-semblables` | `{ "symptome", "avant", "type", "marque", "limite" }` | `{ "cas": [{ "id", "date", "machineId", "symptome", "ref", "distance" }] }` |
| `GET /dossiers`, `POST /dossiers` | les filtres, ou un dossier accepté | les dossiers partagés. La scène et le public ont chacun les leurs (`mac/dossiers.py`) |

- `ok` veut dire que les modèles répondraient maintenant : Ollama tient le modèle, et aucun calcul n'est bloqué.
- `avant` est une date. Aucune visite de ce jour ou d'après n'est lue.
- `ref` et `distance` sont au format de `similaires`, dans `POST /api/propositions`.
- Les modèles font un calcul à la fois. Trois demandes au plus attendent. Au-delà, ou si la scène est active : 503 `occupe`.
- Les dossiers acceptés vivent dans `mac/dossiers.json` : des identifiants et les mots de la panne, aucun nom. Pour repartir à vide, arrête le service et supprime ce fichier.

## Sécurité
- Une seule porte ouverte : le tunnel mène au service, et à rien d'autre du Mac. Essayé de l'extérieur sans le secret : 401 partout, Ollama et les fichiers compris.
- Le secret est comparé en temps constant. Sans secret assez long, le service ne démarre pas.
- `ngrok` ne garde aucune copie des appels sur ce Mac (`--inspect=false`). La voix traverse quand même Vercel et ngrok.
- L'audio passe par un fichier temporaire, effacé dès que `ffmpeg` l'a lu. Un arrêt brutal peut en laisser un : il est effacé au démarrage suivant. La voix et le texte ne vont jamais dans les journaux.
- `ffmpeg` reçoit seulement des formats reconnus à leurs premiers octets, sans accès au réseau.
- La transcription est une donnée. La réponse du modèle est forcée dans des listes fermées, puis vérifiée ici et dans l'app.

## Tester
```bash
mac/.venv/bin/python -m unittest discover -s mac
```
