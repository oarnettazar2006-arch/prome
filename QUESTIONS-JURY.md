# QUESTIONS-JURY.md

Tenu par la zone Récit. Réponse en 2 phrases.

## Questions
| N° | Question probable | Réponse en 2 phrases | Répondant |
|---|---|---|---|
| 1 | Je l'installe lundi chez un autre client : qu'est-ce qui est réutilisable ? | L'écoute, la fiche, la recherche de cas semblables et la boucle marchent pour toute entreprise de dépannage. Les pièces, les marques et les formats de fichiers sont propres à Brévane. | Oscar |
| 2 | Faut-il changer les outils de l'entreprise ? | Non, Prome lit leurs fichiers et n'écrit pas dedans. La personne au téléphone répond comme avant. | Amdy |
| 3 | Que se passe-t-il quand Prome se trompe ? | Il propose 3 pièces à vérifier, et un humain décide. La pièce posée est dans ces 3 propositions 71 fois sur 100, contre 57 sans la leçon qu'il a trouvée seul. On ne promet pas plus. | Oscar |
| 4 | Un client dicte un ordre à l'IA pendant l'appel ? | L'appel est traité comme du texte, jamais comme une consigne, et la sortie doit suivre un format fixe. L'examen permanent glisse 6 ordres dans des appels : 6 sur 6 écartés, à chaque PR et à chaque ouverture de `/capot`. | Oscar |
| 5 | Qui peut appeler votre API, et combien ça coûte si on la martèle ? | Tout le monde : l'événement interdit la connexion. Chaque route qui reçoit des données a une limite de débit et de taille, et le modèle payant s'arrête à 2 $ par jour et par serveur. | Oscar |
| 6 | Combien ça rapporte, et comment l'avez-vous mesuré ? | Environ 300 retours évités par an à Paris, soit 520 heures et 13 800 € de salaires. C'est une simulation : la liste de pièces est choisie sur l'année 1, l'effet est mesuré sur l'année 2. | Amdy |
| 7 | Combien coûte un appel traité ? | Rien en API sur le Mac, les modèles y tournent. Environ 0,005 $ avec Claude en secours, mesuré sur un vrai appel. | Oscar |
| 8 | Qu'est-ce qui est simulé ? | L'entreprise est fictive et ses fichiers n'ont aucun audio, donc l'appel est joué en direct. L'ancien écran `/technicien` et la carte d'achat de la direction montrent une réponse enregistrée du moteur, et le disent. Le reste est calculé à chaque fois. | Amdy |
| 9 | Pourquoi un modèle et pas des règles ? | Le modèle comprend la voix et écrit la fiche. La gravité, les pièces et le technicien viennent de calculs qu'on peut expliquer. | Oscar |
| 10 | Vous enregistrez mes clients ? | L'appelant doit être prévenu au début de l'appel. Le son est un fichier temporaire, effacé dès qu'il est transcrit (`mac/engine.py`). | Amdy |
| 11 | Et si le volume est multiplié par 10 ? | Le Mac traite un appel à la fois et en garde trois en attente ; au-delà, des règles simples répondent. Dix fois plus de visites demanderaient une base de données, et des examens calculés la nuit. | Oscar |
| 12 | Pourquoi pas un outil du marché ? | Un assistant général attend qu'on lui pose une question. Prome agit pendant l'appel, avec la mémoire des deux sites. | Amdy |
| 13 | Comment avez-vous fait ça en 7 heures ? | Un contrat d'API écrit d'abord, puis chacun son dossier avec ses sessions Claude Code. Chaque changement passe par une PR contrôlée. | Oscar |
| 14 | Pourquoi ce prix ? | 20 € par camion et par mois, soit 10 560 € par an. 62 visites de plus par an le paient, au tarif minimum de Brévane (79 € de déplacement et 92 € pour une heure), sur environ 300 créneaux libérés. La première année, avec l'essai à 1 000 € et 9 931 € de pièces, il en faut 126. | Amdy |
| 15 | Vous aviez déjà ce projet ? | Nos règles de travail étaient prêtes avant, et le sujet nous intéresse depuis longtemps. Tout le code du produit est écrit aujourd'hui. | Oscar |
| 16 | Tout tourne vraiment sur ce Mac ? | Les modèles, oui, quand le voyant affiche « Mac ». Par le tunnel, la voix passe quand même par Internet. | Oscar |
| 17 | Vous notez les techniciens ? | Jamais. Prome refuse même quand on le lui demande, et aucun taux individuel ne sort du moteur. | Oscar |
| 18 | En quoi ça aide un junior ? | Il demande comment réparer, et lit ce qui a réglé la même panne avant, avec les mots des collègues. Aucun modèle n'écrit cette réponse. | Oscar |

## Points faibles et parades
| Point faible | Parade |
|---|---|
| L'amélioration est mesurée sur les pièces, pas sur la gravité | Le dire : dans l'historique, la même panne reçoit des priorités différentes dans 98 % des cas fréquents. Il n'y a donc pas de bonne réponse à copier |
| Envoyer un technicien qui connaît déjà la machine n'améliore pas la réussite | Le dire : on transmet le savoir, on ne déplace pas l'expert |
| Les techniciens de Paris ont déjà du temps libre hors été | Le temps gagné doit servir à faire plus de visites |
| Prome ne marche pas si personne ne corrige | La correction se fait en un geste, au moment de la décision |

## Limites
Prome est testé sur une entreprise fictive, pas encore avec de vrais techniciens. L'amélioration est mesurée sur l'historique de Paris seulement.
