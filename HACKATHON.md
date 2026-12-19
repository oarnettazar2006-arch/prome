# HACKATHON.md · contexte de l'événement

Pré-rempli le 18.12.2026, mis à jour le 19.12 à 11h20 avec le dépôt officiel et la transcription du lancement. Des faits seulement, chacun avec sa source.

## Sources
- Dépôt officiel : https://github.com/abhinxx/kaoly-hackathon-2026 (dossier `docs/`). Il fait foi en cas d'écart.
- Lancement du 19.12 à 09h30 : Tom Voire (Kaoly) et Abhi (co-organisateur, jury).
- Page de l'événement : https://builderbase.com/event/kaoly-hackathon
- Site de Kaoly : https://kaoly.fr/en
- Page Luma de l'événement et posts LinkedIn de l'organisation (16 et 17.12.2026)

## L'événement
- Samedi 19.12.2026, Albert School, 18 rue de Paradis, Paris 10e.
- 40 à 50 équipes de deux. Une seule arène : pas de track, pas de prix séparé.
- Le cas : une entreprise simulée, construite par Kaoly d'après de vrais audits. Données 100 % synthétiques.
- But annoncé : rendre cette entreprise « AI-native ». Choisir soi-même le problème au plus fort impact et livrer un produit IA en ligne avant 17h30.

## À rendre sur BuilderBase (5 éléments, `docs/04` officiel)
1. Nom de l'équipe.
2. Dépôt GitHub public.
3. Adresse de l'app en ligne, testable en un clic, sans compte.
4. Lien de démo : vidéo, slides, captures ou visite interactive.
5. Schéma de l'orchestration des agents IA : sur BuilderBase et dans `README.md`.

Contrôle avant l'envoi : `python3 scripts/check_submission.py --url <adresse en ligne>`.

**Dit au lancement** : la présentation contient aussi un contrat avec un prix, pour le CEO. Le jury demandera pourquoi ce prix.

## Ce qui disqualifie
- Une app seulement sur localhost.
- Des résultats écrits à l'avance et présentés comme du direct.
- Un projet ou un code d'avant l'événement rendu comme travail du jour.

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
- 10h00 : début de la construction.
- 12h30 : pizzas.
- 17h00 : gel conseillé par l'organisation.
- **17h30 : limite stricte** de la soumission sur BuilderBase.
- 17h35 à 19h00 : tour 1. Vérification automatique du dépôt, puis binômes de jurés.
- 19h00 à 20h15 : finale, 8 à 10 équipes, 3 min de démo et 2 min de questions.
- 20h35 : résultats.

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
- Réponses (dépôt officiel, sauf mention) :
  1. Oui : il demande de cloner ou de forker le dépôt, données comprises.
  2. Inconnu.
  3. Oui : API, données et outils externes permis, à citer dans `README.md`.
  4. L'entreprise est fictive. Tom et Abhi passent voir les équipes (lancement).
  5. Les 5 éléments ci-dessus.

## Brief du jour (étape 2, à remplir à 09h30)
- Entreprise : Brévane Froid & Cuisine, fictive. Dépannage de froid et de cuisine professionnels. 150 personnes, environ 14,2 M€ de ventes par an.
- Deux sites : Gennevilliers (Paris) et Vénissieux (Lyon, racheté en 2023). Leurs outils n'ont jamais été réunis.
- Situation : 410 000 € de perte en 2025. Procédure de sauvegarde depuis le 14.10.2026.
- Contraintes : ni embauche ni licenciement. Pas d'investissement de plus de 10 000 € sans accord du tribunal.
- Énoncé : ne pas réparer Brévane, construire Brévane 2.0.
- Boussole : un technicien français, en camion, qui ne parle pas anglais et utilise peu l'ordinateur.
- À éviter, dit au lancement : un outil d'audit, un chatbot.
- Jury de la finale, dit au lancement : des CEO. Le produit doit leur donner envie d'acheter.

## Décodage (fiche 01)
| Problème vécu | Utilisateurs | Contraintes | Déjà essayé | Livrables | Non-dit |
|---|---|---|---|---|---|

## Question décisionnelle
- Comment ... ?
- La plupart des équipes proposeront :

## Jury : ce qui les impressionnerait (réponses recueillies sur place)

## Vague 1 (3 à 5 points, avec sources)
