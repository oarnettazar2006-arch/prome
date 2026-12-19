# PROJET.md · Prome

Plan commun d'Oscar et Amdy, réuni le 19.12 à 12h00. Tenu par la zone Récit (`AGENTS.md`, partie 2).

## L'idée
- Nom du produit : **Prome**
- Phrase à retenir : Prome écoute, propose, et apprend de chaque réparation.
- Entreprise du cas : Brévane Froid & Cuisine, dépannage de froid et de cuisine professionnels, Paris et Lyon.
- Utilisateurs : l'équipe appel et planning, le technicien, la présidente. Pas de Prome pour le client.
- Problème vécu : la mémoire de l'entreprise est dans les têtes. Sur les douze derniers mois à Paris, 2 visites sur 3 se font sur une machine déjà dépannée, et plus de 9 fois sur 10 par un technicien qui ne l'a jamais vue (94 %, `interventions_idf.csv`).
- Promesse : quand le client raccroche, tout le monde sait quoi faire.
- Wow 1 : un juré appelle en jouant un vrai client. Il raccroche, et la fiche, la gravité, les pièces probables et le brief du technicien sont prêts.
- Wow 2 : tout a été calculé par un Mac posé en haut de l'amphi.
- Pistes de la grille servies : capture terrain, et mémoire partagée.
- Langue de l'interface : anglais (décision d'Amdy le 19/12 à 15h50, comme le deck et le README). Le client parle français au téléphone : sa phrase reste affichée telle qu'entendue. Le moteur répond en français ; l'interface traduit ses phrases fixes à l'affichage (`frontend/components/prome/anglais.ts`). Un bouton FR/EN (demande d'Amdy à 16h20) repasse l'écran en français ; l'anglais reste la langue par défaut.

## Les écrans
| Écran | Support | La décision qu'on y prend |
|---|---|---|
| Appel et planning | Ordinateur | Qui envoyer, avec quelles pièces, et à quel point c'est grave |
| Technicien | Téléphone | Quoi vérifier sur place, puis valider le compte rendu dicté |
| Présidente | Ordinateur | Acheter ou non des pièces pour les camions |
| Journal de Prome | Grand écran | Aucune : il montre les règles testées, gardées ou rejetées |

## Déployable lundi
- Ce qu'on branche, en lecture seule : journal des appels, visites des deux sites, parc de machines, stocks, planning.
- Validation humaine : Prome propose, une personne accepte, modifie ou refuse. Rien ne part sans elle.
- Réutilisable chez une autre PME de terrain : l'écoute, la fiche, la recherche de cas semblables, la boucle. Propre à Brévane : les pièces, les marques, les deux formats de données.

## Décisions
- 11h10 · Pas de Prome pour le client.
- 11h33 · Wow : l'appel en direct, puis le Mac en haut de l'amphi. Oscar fait le moteur, Amdy l'interface et le récit.
- 11h50 · IA locale sur le Mac d'Oscar. Secours quand le tunnel est coupé : Claude pour la fiche, micro du navigateur pour la voix, puis des règles simples si Claude ne répond pas. Jamais de réponse enregistrée à l'avance.
- 12h00 · Les deux plans sont réunis : appel et planning sur une page, téléphone du technicien, décision de la présidente, journal de Prome.
- 12h00 · Machine de démo : Crêpes & Co (`EQ-242112`). La Boulangerie du Quartier est abandonnée.
- 12h00 · « Environ 300 retours évités », pas 387 : voir Business.

## Parcours principal
1. **Appel.** Le client parle à un humain de Brévane. Prome transcrit, remplit la fiche et propose une gravité, avec ses raisons.
2. **Planning, sur la même page.** Prome propose 3 pièces probables, dit où elles sont, et propose un technicien. Une personne accepte ou corrige.
3. **Technicien.** Il écoute son brief : qui est venu, pour quoi, ce qui a été changé, et l'information à rapporter.
4. **Après.** Il dit une phrase. Le compte rendu est écrit, il le valide.
5. **Boucle.** Prome tire une leçon, la teste sur l'année suivante, et la garde seulement si elle améliore ses propositions.
6. **Présidente.** Un problème répété devient une seule décision, avec son prix et son effet attendu.

## Hors périmètre
- Facture automatique, devis, relances, contrôles d'étanchéité.
- Application pour les clients, le commerce, la logistique ou la finance.
- Bibliothèque de vidéos de réparation : idée pour la suite.
- Écriture dans les vrais outils de Brévane.

## Si on a le temps
- Photo envoyée par le client, reliée à une ancienne réparation.
- Photo de la plaque de la machine, quand une information manque.

## Réel ou simulé
| Élément | Réel | Simulé et annoncé |
|---|---|---|
| Données de Brévane | Jeu de données officiel de l'événement | L'entreprise est fictive |
| Appel | Joué en direct par un juré, transcrit en direct | Le jeu de données ne contient aucun enregistrement audio |
| Fiche, gravité, propositions, brief | Calculés à chaque fois | |
| Décision de la présidente | Calculée sur leurs fichiers | L'effet est une simulation sur le passé |
| Amélioration dans le temps | Mesurée sur 24 mois de visites de Paris | |

## Démo
Voir `docs/DEMO.md`.

## Business
Rien n'est annoncé sans source. Les cases « à mesurer » se remplissent avant 15h00 (tâche X01).

| Mesure | Valeur | Source ou méthode |
|---|---|---|
| Premières visites ratées faute de pièce, Paris | 24,5 % (5 883 en 24 mois) | `interventions_idf.csv`, sans doublons, `piece_a_commander` |
| Pièce vraiment à bord quand il la fallait, Paris, année 2 | 25 % (1 004 sur 3 996) | pièce citée, origine `vehicule` |
| Durée d'un retour, Paris | 104 min, trajet compris | 4 201 retours en 12 mois, calcul d'Amdy |
| Pièces ajoutées dans 44 camions | environ 10 000 € d'achat, puis autant de remplacements dans l'année | choisies sur l'année 1 |
| Retours évités en un an | **environ 300** | Simulation mesurée sur l'année 2 : 398 si chaque pièce est remplacée tout de suite, 337 avec le taux de rupture réel |
| Pièce posée dans les 3 propositions | 57 % sans la leçon, **71 % avec** | Appris sur l'année 1, vérifié sur 3 865 pannes de Paris de l'année 2 |
| Coût par appel | à mesurer | Compté par l'app, Mac et secours |
| Prix du contrat | **20 € par camion et par mois** | Essai : 10 camions, 4 semaines, 1 000 €, installation comprise, pièces en plus. Puis 44 camions : 10 560 € par an. Payé par 62 visites de plus par an. Voir `docs/CONTRAT.md` |

Limite à dire nous-mêmes : le temps gagné ne devient de l'argent que s'il sert à faire plus de visites.
