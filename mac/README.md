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

## Avant d'ouvrir le tunnel, une fois
1. **L'argent d'abord.** Dans la console Anthropic, crée un espace de travail « Prome », avec une limite de dépense mensuelle (10 $ suffisent), puis une clé dans cet espace. C'est la seule limite qui vaut pour tous les serveurs. Sans elle, ne pose pas `ANTHROPIC_API_KEY` sur Vercel : les règles simples répondent quand même.
2. Lance `mac/demarrer.sh` une première fois. Il crée deux secrets dans `frontend/.env.local`, sans les afficher, et réserve ce fichier à ton compte.
3. Pose les quatre variables sur Vercel, puis redéploie :

| Nom | Valeur |
|---|---|
| `PROME_MAC_URL` | l'adresse du tunnel, affichée à l'écran. Elle ne change pas d'un lancement à l'autre |
| `PROME_MAC_SECRET` | `mac/demarrer.sh --copier secret`, puis coller |
| `PROME_SCENE_KEY` | `mac/demarrer.sh --copier cle`, puis coller |
| `ANTHROPIC_API_KEY` | la clé de l'espace « Prome » |

## Démarrer
```bash
mac/demarrer.sh
```
- Cette commande charge les modèles, ouvre le tunnel, empêche la mise en veille et affiche l'état en grosses lettres.
- « PRET » en vert : un essai complet à travers le tunnel vient de réussir. « PANNE » : la raison est écrite dessous. Elle reste à l'écran après un arrêt.
- `Ctrl+C` arrête tout et ferme le tunnel. Le site en ligne continue sans le Mac.
- Si la fenêtre meurt brutalement, le tunnel et le service se ferment seuls en moins de dix secondes.
- Ollama garde ses modèles en mémoire, car d'autres services peuvent s'en servir. Pour rendre la mémoire : `ollama stop ministral-3:3b` et `ollama stop bge-m3`.

## Avant de monter sur scène
1. Sur le Mac, branché et capot ouvert : `mac/demarrer.sh`, et attends « PRET ».
2. `mac/demarrer.sh --copier lien`, puis ouvre ce lien sur l'ordinateur de scène et sur le téléphone du technicien, écran non projeté. Il mène à l'accueil. Il vaut 4 h : ouvre-le dans l'heure qui précède.
3. Sur cet ordinateur, passe un appel d'essai : le voyant dit « Mac ». L'écran du Mac affiche « Réservé à l'ordinateur de scène ».
4. Chaque demande de cet ordinateur réserve le Mac pour dix minutes. Ensuite, il revient au public. Regarde aussi le compteur de requêtes dans le tableau de bord de ngrok : 20 000 par mois.

Pendant ce temps, le public garde un site qui marche : ses appels passent par les règles simples, et son voyant le dit.

**Après le jury** : `mac/demarrer.sh --changer-cle`, pose la nouvelle `PROME_SCENE_KEY` sur Vercel et redéploie. Le cookie de scène dure 4 h dans un navigateur, mais le serveur l'accepte tant que la clé ne change pas. Le lien de scène contient la clé, et peut rester dans un historique ou dans les journaux de Vercel.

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
| `POST /transcription` | l'audio brut, 4 Mo. Au plus 2 min pour la scène, 45 s pour le public | `{ "transcription", "secondes" }` |
| `POST /fiche` | `{ "texte" }`, 2 000 caractères au plus | `{ "client", "type", "marque", "symptome" }` |
| `POST /compte-rendu` | `{ "texte" }`, 2 000 caractères au plus | `{ "resultat", "cause", "texte" }` (`mac/report.py`) |
| `POST /cas-semblables` | `{ "symptome", "avant", "type", "marque", "limite" }` | `{ "cas": [{ "id", "date", "machineId", "symptome", "ref", "distance" }] }` |
| `GET /dossiers`, `POST /dossiers` | rien, ou un dossier accepté | les dossiers partagés. La scène et le public ont chacun les leurs (`mac/dossiers.py`) |

- `ok` veut dire que les modèles répondraient maintenant : Ollama tient le modèle, et aucun calcul n'est bloqué. Si un modèle a quitté Ollama, cette route le rappelle.
- `avant` est une date. Aucune visite de ce jour ou d'après n'est lue.
- `distance` : 0 veut dire identique. Seul le serveur de l'app lit cette réponse, et il relit chaque visite dans ses propres fichiers.
- Les modèles font un calcul à la fois. Trois demandes au plus attendent. Au-delà, ou si la scène est active : 503 `occupe`.
- Les dossiers acceptés vivent dans `mac/dossiers.json` : des identifiants et les mots de la panne, aucun nom. 200 au plus pour la scène, et 200 pour le public. Un fichier abîmé est mis de côté, et la liste repart vide. Pour repartir à vide toi-même, arrête le service et supprime ce fichier.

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
