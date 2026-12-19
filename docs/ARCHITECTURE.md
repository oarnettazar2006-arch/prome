# docs/ARCHITECTURE.md · schémas

Tenu par la zone Moteur. v1 du 19.12 à 11h35 : **c'est la cible**. Chaque boîte est corrigée quand son code est fusionné. Les schémas finaux vont dans `README.md`.

## Schéma 1 · workflow IA du produit

```mermaid
flowchart LR
  C["Appel<br/>voix du client"] --> R{"Le Mac<br/>répond ?"}
  R -->|oui| M["Moteur Mac<br/>Whisper, Ministral, bge-m3, ChromaDB"]
  R -->|non| K["Secours en ligne<br/>Claude, puis règles simples"]
  M --> F["Fiche<br/>client, machine, panne"]
  K --> F
  F --> P["Propositions<br/>gravité, pièces, technicien"]
  D[("Mémoire<br/>53 893 visites, parc, stocks")] --> P
  P --> H["Le planificateur<br/>accepte ou corrige"]
  H --> B["Brief du technicien<br/>puis compte rendu à la voix"]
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

## Répartition du calcul
| Étape | Modèle d'IA | Calcul simple |
|---|---|---|
| Transcrire la voix | oui | |
| Remplir la fiche | oui, sortie vérifiée par un schéma | |
| Reconnaître le client et la machine | | oui |
| Gravité et raisons | | oui, règles visibles |
| Pièces, stock, technicien | | oui, depuis l'historique |
| Brief et compte rendu | oui, seulement à partir des faits fournis | |
| Test d'une leçon | | oui, historique rejoué |

Les décisions importantes viennent donc de calculs qu'on peut expliquer.

## Choix techniques
| Choix | Pourquoi | Alternative écartée |
|---|---|---|
| Une seule app Next.js, sur Vercel et sur le Mac | Même code des deux côtés | Un serveur Python séparé, à maintenir en plus |
| Un moteur local et un secours, derrière la même fonction | Le jury peut tester même si le Mac est éteint | Un tunnel seul : l'app tombe avec le Mac |
| ChromaDB et bge-m3 sur le Mac | 62 % de bonne pièce dans les 3, contre 60 % sans | Une base de vecteurs en ligne, à payer et à surveiller |
| `ministral-3` 3b | 10 machines sur 10 en 3 s | Le 8b : plus lent et moins juste sur nos 10 appels |
| Données préparées une fois en petits fichiers | Réponse rapide en ligne, 47 Mo à ne pas relire | Lire les CSV à chaque appel |
| Leçons gardées dans la session en ligne, dans un fichier sur le Mac | Pas de base de données à installer | Une base en ligne |
| Voix du brief lue par le téléphone | Gratuit et rapide | Une voix payante |

## Points à trancher par un essai
- Modèles locaux : assez rapides sur le Mac ? (O02, réponse à 12h45)
- Mode sans Internet : un navigateur n'ouvre le micro que sur une adresse sécurisée ou sur la machine elle-même. (O06)
- Boucle : les leçons améliorent-elles vraiment les propositions ? (O07)
