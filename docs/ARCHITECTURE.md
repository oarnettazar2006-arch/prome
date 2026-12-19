# docs/ARCHITECTURE.md · schémas

Tenu par la zone Moteur. Mis à jour le 19.12 à 17h10. Chaque boîte est corrigée quand son code est fusionné. Où se trouve chaque étape dans le code : [CODE.md](CODE.md). Les schémas finaux vont dans `README.md`.

## Schéma 1 · workflow IA du produit

```mermaid
flowchart LR
  C["Appel<br/>voix du client"] --> R{"Le Mac<br/>répond ?"}
  R -->|oui| M["Moteur Mac<br/>Whisper, Ministral"]
  R -->|non| K["Secours en ligne<br/>Claude, puis règles simples"]
  R -->|occupé| S["Règles simples"]
  S --> V
  M --> V["Vérification<br/>seuls les mots dits comptent"]
  K --> V
  V --> F["Fiche<br/>client, machine, panne,<br/>ou une question si doute"]
  F --> P["Propositions<br/>gravité, pièces, technicien"]
  D[("Mémoire<br/>53 893 visites, parc, stocks")] --> P
  P --> H["Le planificateur<br/>accepte ou corrige"]
  H --> B["Journée du technicien<br/>brief, camion,<br/>compte rendu à la voix"]
  B --> T["Leçon testée<br/>sur l'historique"]
  T -->|meilleure| D
```

## Schéma 2 · comment on l'a construit

Tenu à jour pendant la journée. Seulement ce qui a eu lieu.

```mermaid
flowchart TB
  A["Dépôt et données officielles"] --> B["Agent d'analyse<br/>entretiens contre données"]
  B --> C["Contrôle par un second calcul<br/>326 doublons trouvés"]
  C --> D["Idée choisie par les humains"]
  D --> E["Contrat d'API<br/>docs/API.md"]
  E --> O["Oscar · moteur<br/>sessions Claude Code"]
  E --> I["Amdy · interface<br/>sessions Claude Code"]
  O --> Q["Pull requests<br/>contrôle des secrets, lint, build"]
  I --> Q
```

## Schéma 3 · le harness, ce qui entoure le modèle

```mermaid
flowchart LR
  O["Outils, en lecture<br/>visites, clients, parc,<br/>contrats, factures,<br/>stocks, planning, équipe"] --> M(("Le modèle<br/>propose"))
  F["Prévu, pas branché<br/>Teams, messagerie,<br/>téléphone, planning en direct"] -.-> O
  D["Droits<br/>seul, humain, jamais"] --> R["La route demande<br/>son droit"]
  R --> M
  M --> C{"Contrôles<br/>mots dits, catalogue,<br/>date, ordres écartés"}
  C -->|écarté| Q["Case vide<br/>et une question"]
  C -->|gardé| H["Une personne<br/>accepte ou corrige"]
  Q --> H
  E["Examen permanent<br/>60 cas écrits à la main"] -->|chaque PR, chaque ouverture| C
```

- Outils : `frontend/lib/harness/tools.ts`. Ce sont des fichiers exportés, pas des connexions en direct. Les lignes sont comptées à chaque demande.
- Brancher un outil : `frontend/lib/data/sources.ts` tient en une fonction, `read()`. Le planning et le stock des camions passent déjà par elle. Un test les remplace sans toucher au moteur. Les autres fichiers sont encore lus directement.
- Droits : `policy.ts`. Un test échoue si une route oublie de demander, ou demande une action hors de la liste.
- Contrôles : `controls.ts`. Chaque ligne est reliée à sa fonction et à son test.
- Examen : `evals/`. Un mauvais client ou une pièce inventée bloque la PR. Les autres échecs restent affichés.
- Limites : il n'y a pas de connexion par personne. Les droits disent qui décide, ils ne prouvent pas qui est au clavier. L'examen juge les règles et les contrôles, pas la qualité des modèles.

## Répartition du calcul
| Étape | Modèle d'IA | Calcul simple |
|---|---|---|
| Transcrire la voix | oui, Whisper sur le Mac. Sans le Mac : le micro du navigateur | |
| Remplir la fiche à la fin de l'appel | oui, Ministral sur le Mac, ou Claude si le Mac est éteint. Listes fermées, puis chaque mot vérifié dans l'appel | règles, si aucun modèle ne répond |
| Remplir la fiche pendant l'appel | | oui, règles de lecture |
| Reconnaître le client et la machine | | oui |
| Gravité et raisons | | oui, règles visibles |
| Pièces, stock, technicien | | oui, depuis l'historique |
| Brief du technicien | | oui, phrases écrites par des règles à partir de l'historique |
| Compte rendu dicté | oui, Ministral sur le Mac, ou Claude si le Mac est éteint, puis chaque mot vérifié | règles, si aucun modèle ne répond |
| Journée du technicien, contenu du camion | | oui, lus dans le planning et le stock |
| Question d'un junior sur une réparation | | oui, comptage sur les réparations passées |
| Question sur l'agenda de l'équipe | | oui, lue dans le planning |
| Test d'une leçon | | oui, historique rejoué |

Les décisions importantes viennent donc de calculs qu'on peut expliquer.

## Choix techniques
| Choix | Pourquoi | Alternative écartée |
|---|---|---|
| L'app Next.js décide, un petit service Python sur le Mac fait tourner les modèles (`mac/`) | Whisper et ChromaDB vivent en Python. Le service ne connaît ni les clients ni les règles | Deux copies de l'app à garder identiques |
| Modèles locaux, aucune API payante pour l'appel | 0 € par appel, 3 s pour 18 s de voix | Transcription et fiche en ligne, payées à chaque appel |
| Un ordre unique pour lire un texte : Mac, Claude, règles (`readers.ts`) | Le jury peut tester même si le Mac est éteint, et chaque réponse dit qui a lu | Un tunnel seul : l'app tombe avec le Mac |
| Claude seulement si le Mac ne répond pas | 0,005 $ par appel de secours, 0 € sinon. Plafond de 2 $ par jour et par serveur, et une limite dans la console | Claude dès que le Mac est lent : deux factures pour un appel |
| Le Mac réservé à la scène, par une clé et un cookie | Un curieux sur le lien public ne ralentit pas la démo. Six appels lancés en même temps : 3,6 à 3,8 s pour la scène, contre 2,9 à 3,1 s au calme | Un second service, avec ses propres modèles : la mémoire du Mac n'y suffit pas |
| Les dossiers acceptés dans un fichier sur le Mac | Le téléphone les voit tout de suite. Sans le Mac, un lien suffit | Une base en ligne |
| ChromaDB et bge-m3 sur le Mac | Retrouver des pannes passées dites avec d'autres mots. Pour choisir la pièce, aucun gain net mesuré une fois la leçon de la boucle apprise : on ne s'en sert pas pour cela | Une base de vecteurs en ligne, à payer et à surveiller |
| `ministral-3` 3b | 10 machines sur 10 en 3 s | Le 8b : plus lent et moins juste sur nos 10 appels |
| Données préparées une fois en petits fichiers | Réponse rapide en ligne, 47 Mo à ne pas relire | Lire les CSV à chaque appel |
| Corrections gardées par le navigateur, réexaminées par le serveur à chaque demande | Pas de base de données, et un visiteur ne change rien pour les autres | Une base en ligne |
| Voix du brief lue par le téléphone | Gratuit et rapide | Une voix payante |

## Points à trancher par un essai
- Modèles locaux : oui, 3,2 à 3,6 s pour 18 s de voix, par l'app (O03, 12h32).
- Mode sans Internet : un navigateur n'ouvre le micro que sur une adresse sécurisée. Le Mac fabrique son certificat, et l'ordinateur de scène l'accepte une fois. Prouvé sur une seule machine, toute sortie réseau bloquée. À refaire avec deux ordinateurs (`mac/README.md`).
- Boucle : oui. Sur les pannes de Paris de l'année 2, la pièce posée est dans les 3 propositions 71 fois sur 100, contre 57 sans la leçon que Prome a trouvée (O07).
