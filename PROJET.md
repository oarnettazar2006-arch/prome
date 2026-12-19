# PROJET.md · Prome

Écrit le 19.12 à 11h35, depuis l'idée validée par Oscar. Tenu par la zone Récit (`AGENTS.md`, partie 2).

## L'idée
- Nom du produit : **Prome**
- Phrase à retenir : Prome écoute, propose, et apprend de chaque réparation.
- Entreprise du cas : Brévane Froid & Cuisine, dépannage de froid et de cuisine professionnels, Paris et Lyon.
- Utilisateurs : la personne qui répond au téléphone, le planificateur, le technicien. Trois métiers, pas un de plus.
- Problème vécu : la mémoire de l'entreprise est dans les têtes. Dans 2 visites sur 3, la machine a déjà été dépannée. Dans 97 % de ces cas, par un autre technicien.
- Promesse : quand le client raccroche, tout le monde sait quoi faire.
- Wow 1 : un juré appelle en jouant un vrai client. Il raccroche, et la fiche, la gravité, les pièces à vérifier et le brief du technicien sont prêts.
- Wow 2 : tout a été calculé par un Mac posé en haut de l'amphi.
- Pistes de la grille servies : capture terrain, et mémoire partagée.
- Langue de l'interface : français.

## Déployable lundi
- Ce qu'on branche, en lecture seule : journal des appels, visites des deux sites, parc de machines, stocks, planning.
- Validation humaine : Prome propose, le planificateur décide. Aucune visite n'est créée ou déplacée sans lui.
- Réutilisable chez une autre PME de terrain : l'écoute, la fiche, la recherche de cas semblables, la boucle. Propre à Brévane : les pièces, les marques, les deux formats de données.

## Décisions
- 11h10 · Pas de Prome pour le client. Trois métiers au plus.
- 11h15 · Un seul Prome, deux moteurs : le Mac, ou le cloud s'il est éteint. Les deux calculent vraiment. Jamais de réponse enregistrée à l'avance.
- 11h33 · Wow : l'appel en direct, puis le Mac en haut de l'amphi. La correction d'une gravité reste une fonction, plus le wow.
- 11h33 · Oscar fait le moteur. Amdy fait l'interface et le récit.
- 11h35 · Client de la démo : Boulangerie du Quartier (`CLI-11076`).

## Parcours principal
1. **Appel.** Le client parle à un humain de Brévane. Prome transcrit, remplit la fiche et propose une gravité, avec ses raisons.
2. **Planning.** Prome propose 3 pièces à vérifier, dit où elles sont, et propose un technicien. Le planificateur accepte ou corrige.
3. **Camion.** Le technicien écoute son brief : qui est venu, pour quoi, ce qui a été changé, et l'information à rapporter.
4. **Après.** Il dit une phrase. Le compte rendu est écrit, il le valide.
5. **Boucle.** Prome tire une leçon, la teste sur l'historique, et la garde seulement si elle améliore ses propositions.

## Hors périmètre
- Facture automatique, devis, relances, contrôles d'étanchéité.
- Application pour les clients ou pour le commerce.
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
| Amélioration dans le temps | Mesurée sur 24 mois de visites de Paris | |

## Démo
Voir `docs/DEMO.md`.

## Business
Rien n'est annoncé sans source. Les cases « à mesurer » se remplissent avant 15h00 (tâche X01).

| Mesure | Valeur | Source ou méthode |
|---|---|---|
| Premières visites ratées faute de pièce, Paris | 24,5 % (5 883 en 24 mois) | `interventions_idf.csv`, sans doublons, `piece_a_commander` |
| Durée d'un retour faute de pièce | 1 h 30, trajet compris | Dit par un technicien senior, non chronométré |
| Bonne pièce dans les 3 propositions | 21 % en décembre 2024, 60 % à l'automne 2026 | Historique rejoué jour par jour, sans voir le futur |
| Retours évités | à mesurer | Pièce proposée et disponible sur le site |
| Coût par appel, cloud et Mac | à mesurer | Compté par l'app |
| Prix du contrat | à fixer | Pilote sous 10 000 €, le seuil du tribunal |

Limite à dire nous-mêmes : le temps gagné ne devient de l'argent que s'il sert à faire plus de visites.
