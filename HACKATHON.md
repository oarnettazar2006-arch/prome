# HACKATHON.md · contexte de l'événement

Pré-rempli le 18.12.2026 depuis les pages publiques de l'événement. La partie « Brief du jour » se remplit à l'étape 2 de `kaoly-lancement` (fiche 01 de `kaoly`). Des faits seulement, chacun avec sa source.

## Sources
- Page de l'événement : https://builderbase.com/event/kaoly-hackathon
- Site de Kaoly : https://kaoly.fr/en
- Page Luma de l'événement et posts LinkedIn de l'organisation (16 et 17.12.2026)

## L'événement
- Samedi 19.12.2026, Albert School, 18 rue de Paradis, Paris 10e.
- 40 à 50 équipes de deux. Une seule arène : pas de track, pas de prix séparé.
- Le cas : une vraie entreprise traditionnelle européenne, révélée au lancement, avec son jeu de données opérationnelles réel, audité et anonymisé par Kaoly.
- But annoncé : rendre cette entreprise « AI-native ». Choisir soi-même le problème au plus fort impact et livrer un produit IA en ligne à 17h00.

## Règles de rendu (page de l'événement)
1. **En ligne.** Le jury ne clone aucun dépôt et ne lance aucun serveur local. Une app seulement sur localhost est disqualifiée. Hébergement : Vercel, Railway, Render, Cloudflare ou VM d'un sponsor.
2. **Dépôt public avec un lien de démo.** L'URL de la démo est dans `README.md`. Vidéos d'écran, vidéos IA, visites HTML interactives et slides sont acceptées. Le jury note la clarté du problème et la preuve que le produit marche.
3. **Schéma du workflow IA.** Un schéma Mermaid, SVG ou image : comment on a étudié les données, routé les modèles ou les agents, et construit le système. Pas de copie brute de prompts.

## Grille sur 100 points
Démo d'abord. Vérifié dans le code. Les 8 à 10 meilleures équipes passent en finale sur scène : 3 min de démo, 2 min de questions.

| Critère | Points | Ce que dit la page | Ce qui le maximise | Propriétaire |
|---|---|---|---|---|
| Démo, clarté, preuve en direct | 35 | URL hébergée qui marche, problème et produit expliqués clairement, exécutions en direct sur le dataset de l'événement | Wow dans les 30 premières secondes, parcours réel sur le vrai dataset, README et vidéo nets | |
| Valeur business réelle | 30 | Impact mesurable sur les opérations réelles de l'entreprise, ou outil que Kaoly et des patrons de PME pourraient déployer lundi | Heures et euros mesurés sur le dataset, coût par cas mesuré, « déployable lundi » prouvé | |
| Créativité et ambition | 25 | Produit qui recâble le fonctionnement d'une entreprise traditionnelle : capture terrain, mémoire d'entreprise partagée, nouvelles boucles de communication, nouvelles sources de revenus | Un angle que peu d'équipes auront (P ≤ 0,3), défendable | |
| Schéma du workflow IA et architecture du code | 10 | Schéma visuel, plus une vérification du code après la démo : le build marche comme annoncé et l'équipe le comprend | Deux schémas Mermaid propres, les deux savent expliquer chaque dossier | |

**Joker code** : une équipe au code solide qui manque de temps pour la démo peut quand même être reprise au tour 1.

## Horaires
- 09h00 : ouverture, café, badges, Wi-Fi.
- 09h30 : lancement. Présentation de Kaoly, révélation du cas, explication de la notation.
- 10h00 : ouverture des données, début des 7 heures de build.
- 17h00 : gel des rendus. Sur BuilderBase : URL en ligne, dépôt public, lien de démo, schéma du workflow.
- 17h10 : tour 1. Des binômes de jurés regardent les démos et vérifient le code des meilleurs rendus.
- 19h00 : finale sur scène, 8 à 10 équipes, 3 min de démo et 2 min de questions.
- 21h00 : résultats et verre de clôture.

## Prix
- 1er : vols aller-retour Paris San Francisco pour les deux. En plus, d'après l'organisation : deux places dans le programme Murmell Birds et une rencontre avec les fondateurs de Leadbay à San Francisco.
- 2e : un Mac mini chacun.
- 3e : 300 € chacun.

## Jury et partenaires (sources : page Luma, posts LinkedIn de l'organisation)
- Jury annoncé : des CEO d'entreprises qui ont levé des millions, et le CEO de l'entreprise du cas.
- Yanis Grigy, CEO de Fleuret AI : tests d'intrusion menés par IA. L'organisation l'a présenté ainsi : « So maybe secure your demo. »
- Ludovic Granger, CEO de Leadbay (YC F25) : Leadbay donne des crédits aux participants.
- Kaoly, organisateur : Tom Voire (cofondateur et CEO) et Simon Ramos (cofondateur et directeur général). Rôle exact au jury : à confirmer au lancement.
- Partenaires cités : Fleuret, Adaption Labs, Needle, Leadbay, Murmell, EUGENAI (Nathan Skwarek aide à l'organisation), Albert School (lieu).
- D'autres partenaires devaient être annoncés le 17.12 : à vérifier.

## Kaoly : ce qu'ils vendent (source : kaoly.fr)
- Ils interrogent les employés d'une PME par des entretiens menés par IA, cartographient ses process et installent un premier agent en 48 h, gratuitement. Ensuite, un forfait mensuel par agent, sans frais de mise en place.
- Livrable client : la carte des process, chaque élément relié à sa source, et la liste des agents possibles, chiffrés en heures et en euros et classés par retour sur investissement.
- Graphe de contexte de l'entreprise : toute l'entreprise reliée à ses sources.
- Agents assemblés à partir de composants déjà en production chez d'autres clients.
- Les outils du client sont branchés en lecture seule. Ses logiciels ne changent pas.
- Contrôle : au-dessus d'un seuil fixé par le client, l'agent demande une approbation humaine. Chaque action est journalisée.
- Cas clients cités : rapports périodiques remplis dans le gabarit Word du client, reporting mensuel ramené à une seule relecture, milliers d'avis lus automatiquement, rapport d'exploitation produit automatiquement chez un promoteur immobilier.
- Post de Tom Voire (« company brain ») : une mémoire d'entreprise qui stocke tout ce que l'entreprise sait, donne une place logique à chaque information, gère les droits et l'historique, affiche la même information de plusieurs façons, se travaille à plusieurs et marche avec n'importe quel agent.

## Données (à confirmer au lancement)
- Questions à l'organisation, à 09h30 ou juste après :
  1. Peut-on mettre le dataset dans notre dépôt public ? (Le dépôt doit être public et la démo doit tourner sur le dataset.)
  2. Le pitch de la finale se fait en anglais ou en français ?
  3. Peut-on utiliser des API et outils externes payants ?
  4. Le CEO de l'entreprise répond-il à des questions pendant la journée ?
  5. Format exact de la soumission BuilderBase ?
- Réponses :

## Brief du jour (étape 2, à remplir à 09h30)
- Entreprise (anonymisée ou non), secteur, taille :
- Énoncé, mot pour mot :
- Fichiers du dataset (détail dans `docs/DONNEES.md`) :
- Ce que le CEO de l'entreprise a dit de ses douleurs :
- Ce que la notation précise de plus à l'oral :

## Décodage (fiche 01)
| Problème vécu | Utilisateurs | Contraintes | Déjà essayé | Livrables | Non-dit |
|---|---|---|---|---|---|

## Question décisionnelle
- Comment ... ?
- La plupart des équipes proposeront :

## Jury : ce qui les impressionnerait (réponses recueillies sur place)

## Vague 1 (3 à 5 points, avec sources)
