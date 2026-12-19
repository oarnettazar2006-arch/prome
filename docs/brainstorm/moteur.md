# Propositions pour le moteur, et comment Prome s'améliore sans arrêt

> Recherche du matin, certains chiffres ont été corrigés depuis : voir `PROJET.md`.

Écrit par la session d'Amdy le 19.12 à 12h00. Ce sont des propositions : Oscar décide de sa zone.
Chaque chiffre vient de `data/`, sans les 326 doublons. Paris seulement, sauf mention. Les calculs sont dans `docs/brainstorm/analyse/`, et `CHIFFRES.md` dit comment les relancer.

## 1. Ce qui colle déjà

- Le parcours de `PROJET.md` et le brainstorm d'Amdy disent la même chose : écouter, proposer, un humain décide, apprendre.
- `POST /api/decisions` garde ce qui a été proposé, ce qui a été décidé et la raison. La recherche appelle cela une « trace de décision ». Presque aucun produit ne la garde.
- `aDemander` dans le brief : Prome demande au terrain l'information qui lui manque. Aucun produit trouvé ne le fait.
- Machine de démo, choisie avec Oscar : Crêpes & Co, `EQ-242112`, 13 visites et 11 techniciens.

## 2. Six propositions, de la moins chère à la plus chère

| N° | Tâche | Proposition | Ce que disent les données | Script |
|---|---|---|---|---|
| 1 | O04 | Ne pas favoriser le technicien qui « a déjà vu la machine » | Aucun effet : 69 % de réussite au premier passage contre 69 % (347 cas en année 2) | `quitech.py` |
| 2 | O04 | Classer d'abord par « pièce probable à bord », puis par niveau du technicien. Ne pas utiliser sa réussite passée sur ce type d'appareil. Ne jamais afficher de score | La pièce qui manquait était dans un autre camion de Paris dans 33 % des cas, et au magasin dans 29 % de plus. Senior 72 %, junior 63 %. À type d'appareil égal, la réussite passée ne prédit rien : 69,4 % contre 68,6 % | `camions.py`, `quitech.py` |
| 3 | O05 | Déclencher `aDemander` sur une répétition : même famille de pièce changée deux fois en moins de 12 mois sur la machine. Demande : « cherche la cause », avec une photo | 283 cas, 262 machines. Le second technicien est un autre dans 96 % des cas | `recur.py` |
| 4 | O05 | « Tant que tu es là » : citer dans le brief la machine la plus fragile du même client | Un client a 5,4 machines en moyenne. 41 % rappellent pour une autre machine sous 60 jours. Risque d'une machine : tableau de la partie 3 | `fragile.py`, `cascade.py` |
| 5 | O03 | Remplir `questionsAPoser` avec une question de bon sens avant d'envoyer quelqu'un, pour les clients sous contrat seulement | En 12 mois, 371 visites sous contrat ont fini en « porte mal fermée ou surcharge », 127 min chacune. Hors contrat, ces visites sont facturées 227 € en moyenne : celles-là, on les garde | `triage.py` |
| 6 | O07 | Deux sources de leçons au lieu d'une : les corrections humaines (déjà prévu), et les répétitions que Prome trouve seul. Le journal montre aussi les leçons rejetées | Six règles déjà testées, dont trois rejetées : partie 3 | voir partie 3 |

Le symptôme seul ne suffit pas pour la proposition 5 : selon le symptôme, 9 à 16 % des visites finissent en mauvaise utilisation. Il faut poser la question.

## 3. Règles déjà testées, pour le journal des leçons

À recalculer par l'app ou par un script du dépôt. Ne jamais les recopier à la main : l'événement interdit les chiffres écrits en dur.

| Règle | Résultat sur l'année 2 | Verdict | Script |
|---|---|---|---|
| Renvoyer le technicien qui connaît la machine | 69 % contre 69 % | Rejetée | `quitech.py` |
| Envoyer celui qui réussit le mieux sur ce type d'appareil | 69,4 % contre 68,6 % à type égal | Rejetée | `quitech.py` |
| Réserver les seniors aux retours qui coûtent le plus | senior 72 %, junior 63 %, même écart en année 1 | Gardée | `quitech.py` |
| Une panne en entraîne une autre chez le même client sous 30 jours | 24,6 % contre 24,1 % sur une période témoin | Rejetée | `cascade.py` |
| Une machine à trois pannes dans l'année mérite une inspection | 58 % retombent en panne, contre 37 % sans panne | Gardée | `fragile.py` |
| Ajouter 15 références dans les 44 camions, pour 9 931 € | environ 300 retours évités sur 3 049 visites sans la pièce | Gardée | `budget.py`, `liste10k.py` |

Ce qui annonce une panne dans l'année :

| Signal | Risque faible | Risque fort |
|---|---|---|
| Pannes l'année d'avant | aucune : 37 % | trois : 58 % |
| Mise en service | depuis 2021 : 30 % | avant 2010 : 57 % |
| Type | hotte : 16 % | machine à glaçons : 56 % |

## 4. Garde-fous du test d'une leçon

1. Apprendre sur l'année 1, vérifier sur l'année 2. Jamais sur les mêmes cas.
2. Écrire le chiffre visé avant le test.
3. Exiger un écart plus grand que deux fois l'incertitude. Avec 347 cas à 69 %, l'incertitude est d'environ 2,5 points.
4. Trop peu de cas : statut « pas assez de cas ». Ni gardée, ni rejetée.
5. Pour une corrélation, comparer à une période témoin : même client, même durée, un an plus tôt ou plus tard. C'est ce test qui a écarté l'effet domino.
6. Retester chaque leçon sur les trois derniers mois. Sans effet, elle sort du journal.

## 5. Comment Prome améliore l'entreprise sans arrêt

**Trois sources de leçons.**
- Un humain corrige une proposition. C'est `POST /api/decisions`.
- Prome regarde où il se trompe le plus. Exemple : la bonne pièce est dans ses 3 propositions 61 % du temps à Paris, 50 % à Lyon. À Lyon, 45 % des bons n'ont pas d'identifiant de machine. La leçon : demander la photo de la plaque à Lyon d'abord.
- Prome repère une répétition : une pièce changée deux fois, une machine à trois pannes.

**Deux preuves, dans cet ordre.**
- Le passé : la leçon est rejouée sur l'historique, sans voir le futur.
- Le présent : un essai sur une partie seulement. Exemple : les nouvelles pièces dans 10 camions sur 44 pendant 4 semaines, comparés aux 34 autres.
- Le rejeu dit ce qui se serait passé. Seul l'essai dit ce qui se passe.

**Une sortie.** Une leçon sans effet est retirée. La mémoire ne grossit pas sans fin.

**Qui décide.** Rien à payer : le technicien ou le planificateur. De l'argent ou plusieurs services : la direction. Proposition sans nouveau métier ni nouvel écran : un champ `aDecider` dans `GET /api/apprentissage`, affiché en haut de l'écran « Ce que Prome a appris ».

**Un exemple complet.**
1. Constat : 3 049 visites sans la bonne pièce en 12 mois. La pièce était à bord dans 25 % des cas.
2. Leçon : 15 références de plus, choisies sur l'année 1.
3. Preuve par le passé : environ 300 retours évités en année 2, pour 9 931 €. C'est une simulation sur les données de Brévane. C'est sous le seuil du tribunal.
4. Décision : la direction accepte un essai sur 10 camions.
5. Preuve par le présent : 4 semaines plus tard, on compare les deux groupes.
6. Suite : on étend, ou on retire.

## 6. Les technologies vues dans le monde, et leur place ici

Détail et sources : `docs/brainstorm/recherche.md`.

| Technologie | Qui | Chez nous aujourd'hui | Plus tard |
|---|---|---|---|
| Écoute de l'appel en direct | Aircall AI Assist Pro. Brévane a déjà Aircall | O03 : micro, transcription, fiche vérifiée par un schéma | Se brancher sur Aircall |
| Compte rendu à la voix | ServiceTitan, AskWhiz, Workvoice | `POST /api/comptes-rendus` | |
| Caméra ou lunettes | Zuper Glass, Meta avec Onsite | Photo de la plaque, si on a le temps | Lunettes |
| Savoir des anciens | Aquant | O04 et O05 : cas semblables, brief | |
| Prévoir sans capteur | Vixxo : 3 réparations en 90 jours | Les trois signaux de la partie 3 | Capteurs sur les machines à risque |
| Pièces du camion | Pratique connue : une liste par technicien | La liste à 9 931 €, testée sur l'historique | Réassort automatique |
| Mémoire qui se range la nuit | Anthropic « dreaming », en accès limité | O07, plus les garde-fous de la partie 4 | |
| Plusieurs causes testées en parallèle | Agent d'AWS, pour l'informatique | Proposition 3 : une hypothèse, une demande au terrain | |

## 7. Limites

- L'inventaire des camions est celui de novembre 2026, pas celui de chaque jour passé.
- Les visites préventives d'aujourd'hui ne font pas baisser les pannes dans les données : 761 pannes dans les 30 jours avant, 790 après. On ne promet pas « moins de pannes ». On promet de mieux cibler et de mesurer.
- Mesuré pour `PROJET.md` : un retour dure 104 min à Paris, trajet compris (4 201 retours en 12 mois). Le technicien senior disait 1 h 30.
