# PROME : le brainstorm d'Amdy

> Recherche du matin, certains chiffres ont été corrigés depuis : voir `PROJET.md`.

Contexte commun pour les deux sessions Claude Code. C'est une **proposition à comparer** avec celle d'Oscar, pas une décision finale.

**En une phrase :** PROME travaille à côté de chaque personne de Brévane, et quand un problème se répète, il le fait remonter à celui qui peut le régler.

## 1. Le fil rouge : une vraie machine

La machine à glaçons de Crêpes & Co (EQ-242112, sans contrat) : 9 pannes, 13 visites, 11 techniciens différents, la pompe changée 3 fois en moins de 6 mois. Cette pompe (POMPE-FRI-100) coûte 41 € à l'achat. Aucun des 11 techniciens ne l'a aujourd'hui dans son camion.

On suit cette seule panne du début à la fin, à travers toutes les pages.

## 2. Deux formats, un seul PROME

| Format | Pour qui | Pourquoi |
|---|---|---|
| **Application sur téléphone** | Techniciens et monteurs (82 personnes), puis les 9 commerciaux terrain | Toujours en déplacement : voix, caméra, un gros bouton |
| **Application web sur ordinateur** | Service client, planning, logistique, finance, direction | Derrière un écran toute la journée : plus de place pour les preuves et les chiffres |

Derrière, c'est le même PROME : mêmes données, mêmes règles, même mémoire. Ce que le technicien fait sur son téléphone apparaît tout de suite sur l'ordinateur des autres.

Tout est servi par un seul site, sans compte ni installation. Le QR code ouvre la vue technicien sur un téléphone. Si on ouvre cette vue sur un ordinateur, elle s'affiche dans un cadre de téléphone. Les vues d'ordinateur restent lisibles sur un téléphone, en plus simple.

Tous les espaces ont la même structure et montrent **une décision à la fois**, en cinq points :

| Point | Ce qu'on lit à l'écran |
|---|---|
| Contexte | Ce que PROME a lu (documents cliquables) |
| Détection | Le problème ou l'occasion |
| Preuve | Les interventions, appels, factures qui le confirment |
| Recommandation | Quoi faire, pourquoi, combien ça rapporte |
| Suivi | Comment on saura si ça a marché |

**Chacun a son PROME.** Sur chaque espace, un bouton micro : « Dis ce que tu veux faire ». PROME répond par une décision dans ce même format, jamais par une longue conversation.

**Service client et planning sur la même page.** Aujourd'hui, ce sont deux métiers : l'un prend l'appel, l'autre choisit le technicien « à l'œil ». PROME propose le technicien dès l'appel. Le planificateur garde la main sur les cas difficiles.

Puis trois boutons : **Accepter, Modifier, Refuser**. Si on refuse, PROME demande pourquoi et l'apprend. Rien ne part sans le clic d'un humain. Ce ne sont pas des chats.

| Espace | Format | Personnes | La décision du jour | Niveau |
|---|---|---|---|---|
| Service client et planning | Ordinateur | 18 | Pendant l'appel : le plan d'action et le technicien à envoyer | **Complet** |
| Technicien | Téléphone | 82 | Panne répétée, pièces probables, rapport écrit par la caméra | **Complet** |
| Logistique | Ordinateur | 10 | Quoi mettre dans quel camion | Quatrième, si les trois autres marchent |
| Direction | Ordinateur | 6 | Accepter les 9 931 € de pièces | **Complet** |
| Commercial | Téléphone pour les 9 sur le terrain, ordinateur pour les 8 au bureau | 17 | Proposer un contrat aux clients à 3 pannes ou plus | Ensuite, si le reste marche |
| Finance | Ordinateur | 7 | Facturer le travail fait et oublié | Ensuite, si le reste marche |

Un espace pas prêt n'apparaît pas à l'écran. Qualité, RH, études et informatique (10 personnes) : dans l'explication, pas dans l'application.

## 3. Trois boucles, nuit et jour

| Boucle | Rythme | Ce qu'elle fait |
|---|---|---|
| **Directe** | en secondes | Écoute ou regarde, propose, la personne décide, PROME note la décision |
| **De nuit** (sur la VM) | en continu | Relit appels, mails, Teams, interventions, stocks. Cherche ce qui se répète. Écrit une règle et la teste sur les deux ans passés. La garde seulement si elle fait mieux |
| **De l'entreprise** | chaque semaine | Transforme un problème répété en une décision pour la bonne personne, puis mesure l'effet. Pas d'effet : la règle est retirée |

**Quand ça remonte à la direction :** le problème se répète ET la personne concernée ne peut pas le régler seule (argent, autre service).

**Comment on prouve qu'il travaille nuit et jour :** un journal en direct, avec de vraies lignes horodatées. On la lance le plus tôt possible. Aucune ligne inventée.

**La prévention : « tant que tu es là ».** Un client a 5 machines en moyenne, et 41 % rappellent pour une autre machine dans les 60 jours. Quand le technicien a fini la réparation demandée, PROME lui montre la machine la plus fragile du client et lui demande une vérification et une photo.

Ce qui annonce une panne dans l'année (année 2, Île-de-France) :

| Signal | Risque faible | Risque fort |
|---|---|---|
| Pannes l'année d'avant | aucune : 37 % | trois : 58 % |
| Âge de la machine | mise en service depuis 2021 : 30 % | avant 2010 : 57 % |
| Type | hotte : 16 % | machine à glaçons : 56 % |

**Chercher la cause : PROME mène l'enquête.** Quand il voit une répétition, il écrit une hypothèse (« le frigo, puis le four, puis le micro-ondes : même prise électrique ? »). Il regarde si les données la confirment. Si elles ne suffisent pas, il **demande au prochain technicien sur place ce qui manque** : une photo de la prise, une température, une mesure. La réponse confirme ou rejette l'hypothèse. Si elle est confirmée, on traite la cause au lieu de réparer trois fois.

**Comment un problème monte :**
1. Même pièce changée deux fois sur la même machine en moins d'un an (262 machines en Île-de-France) : le **technicien** est prévenu avant d'arriver, et son **chef d'équipe** aussi.
2. Même panne sur beaucoup de machines : **logistique** ou **directeur des opérations**.
3. Il faut de l'argent ou toucher plusieurs services : **présidente**.

**Quel technicien envoyer, deux règles testées sur les données (Île-de-France) :**

| Règle essayée | Résultat au 1er passage | Décision de PROME |
|---|---|---|
| Renvoyer celui qui a déjà vu cette machine | 69 % contre 69 % (347 cas) | **Rejetée** : aucune différence |
| Envoyer celui qui réussit le mieux sur ce type d'appareil | 69,4 % contre 68,6 % à type égal | **Rejetée** : aucune différence nette |
| Tenir compte du niveau | senior 72 %, junior 63 % | **Gardée** : un senior là où un retour coûte le plus |

Dans 97 % des cas, le technicien n'a jamais vu la machine. PROME lui donne donc la mémoire de ceux qui sont passés avant lui. On n'affiche **jamais** le score d'un technicien.

## 4. Le backtest : comment PROME prouve qu'il a raison

Les données couvrent deux ans. PROME **apprend sur l'année 1** (jusqu'au 30/11/2025) et **passe l'examen sur l'année 2**, qu'il n'a pas vue.

**La règle d'or :** un mur de date. Quand PROME rejoue un jour, il ne lit que ce qui existait ce jour-là. Sans ça, il triche sans le vouloir.

**À quoi il sert :**
- **Dans la boucle de nuit :** chaque nouvelle règle passe l'examen avant d'être adoptée. Si elle ne fait pas mieux que l'existant, elle est rejetée.
- **Pour l'utilisateur :** chaque recommandation peut dire « sur vos deux dernières années, voilà ce que ça aurait donné ».
- **Pour la preuve :** nos chiffres viennent de leurs données, pas d'une promesse.

**Résultats déjà obtenus :**

| Ce qu'on a testé | Résultat sur l'année 2 | Verdict |
|---|---|---|
| Deviner la pièce à partir du symptôme, du type et de la marque (4 016 visites sans la pièce, deux agences) | Bonne en 1er choix : 34 %. Dans les 3 premiers : 59 %. Dans les 5 premiers : 68 % | Utile comme « pièces probables » |
| Remplacer le contenu des camions par les 30 pièces les plus demandées (Île-de-France) | 60 % des besoins prévus au kit, contre 30 % aujourd'hui | Bon, mais trop cher d'un coup (environ 150 k€) |
| La même idée avec moins de 10 k€ | environ 300 retours évités en un an pour 9 931 € | **Gardée** |
| Renvoyer le technicien qui connaît déjà la machine | 69 % contre 69 % | **Rejetée** |
| Envoyer celui qui réussit le mieux sur ce type d'appareil | 69,4 % contre 68,6 % | **Rejetée** |
| Effet domino : une machine en panne entraîne une autre machine du même client sous 30 jours | 24,6 % contre 24,1 % un an plus tôt ou plus tard | **Rejetée** à l'échelle de tous les clients, à surveiller client par client |
| Les machines déjà tombées en panne retombent plus souvent | 58 % après trois pannes, 37 % sans panne | **Gardée** |

**Limites à connaître :** le contenu des camions est celui d'aujourd'hui, pas celui de chaque jour passé. Le backtest dit ce qui se serait probablement passé, pas ce qui arrivera à coup sûr.

**Ce n'est pas le produit, c'est sa preuve.** Le produit, c'est la décision que chacun reçoit.

## 5. La décision qui remonte à Marion

Un vrai problème répété, trouvé dans les données (Île-de-France) :

- En un an, 3 049 visites de dépannage se sont terminées sans la bonne pièce.
- La bonne pièce était à bord dans **25 %** des cas seulement. Le kit date de 2019, selon le directeur des opérations.
- Les deux tiers des références d'un camion n'ont jamais servi à son technicien en deux ans.
- **Proposition : 9 931 € de pièces (15 références) réparties dans 44 camions.** C'est sous la limite de 10 k€ fixée par l'administratrice.
- **Effet : environ 300 retours évités en un an.** C'est une simulation sur leurs données : liste choisie sur l'année 1, effet calculé sur l'année 2, ruptures comprises.
- La pompe à 41 € de Crêpes & Co est dans la liste, pour les 12 camions de cuisine.

Condition : une pièce de chaque par camion, remplacée après usage.

## 6. Le business

**Le piège :** gagner du temps ne fait pas gagner d'argent tout seul. Les salaires restent les mêmes, puisqu'on ne licencie pas. Le temps gagné vaut de l'argent **seulement si on le remplit avec du travail qu'on peut facturer**. Ce travail existe : environ 3 320 appareils hors contrat sont en retard sur un contrôle obligatoire que Brévane ne leur propose jamais (94 min, 145 € en moyenne).

| D'où vient l'argent | Par an | Solidité |
|---|---|---|
| Interventions faites et jamais facturées | environ 210 k€ | Mesuré. Le travail est déjà payé, donc presque tout est du résultat |
| Contrats perdus sans aucune proposition envoyée | jusqu'à 188 k€ | Mesuré. C'est du chiffre d'affaires, tous ne signeront pas |
| Environ 1 300 retours évités, remplis avec des contrôles | jusqu'à 200 k€ | Estimé |
| **Total identifié** | **jusqu'à 600 k€** | L'objectif est 1 M€ : on ne dit pas qu'on y est |

**Trésorerie tout de suite :** 68 k€ à facturer maintenant, 804 k€ TTC d'impayés jamais relancés.

**L'exemple le plus parlant :** 9 931 € de pièces, environ 300 retours évités, environ 520 heures libérées, soit environ 330 contrôles possibles et 48 k€ facturables.

**Les deux postes refusés** (service client et devis) : PROME fait ce travail. Une chargée de clientèle déclare environ 4 h 30 par jour à créer les demandes, chercher les contrats et appeler le planning.

**Notre prix :** rien à l'entrée, un pourcentage de l'argent retrouvé. Pas d'investissement, donc compatible avec la sauvegarde. Le pourcentage reste à choisir.

## 7. La forme de décision commune

Une seule forme, partagée par tous les espaces :
`espace, contexte[], detection, preuves[], recommandation, gain, gain_type (mesuré ou estimé), suivi, statut, raison_du_refus, regle_source, effet_mesure`

**Mise à jour de 12h00 :** `PROJET.md` fait foi. On prend son client de démo et ses trois métiers. Ce qui reste utile ici est repris dans `docs/brainstorm/moteur.md`.

## 8. À décider à deux

- Ce qu'on garde de chaque brainstorm.
- Les espaces construits aujourd'hui (proposition d'Amdy : service client, technicien, CEO).
- Le contrat et le prix à montrer au CEO (demandés au lancement). Proposition d'Amdy : pas de frais d'entrée, on se paie sur l'argent retrouvé. Le montant reste à fixer.
- Qui fait quoi.

## Sources

Tous les chiffres viennent de `data/`, après retrait des 326 visites en double. Les calculs et la façon de les relancer sont dans `docs/brainstorm/analyse/CHIFFRES.md`.
