# Fiche 02 · Trouver et choisir l'idée (10h30 à 10h50)

But : une idée que peu d'équipes auront, démontrable en direct sur le dataset, construite en 4 h, qui rapporte des points sur les 4 critères.
Entrée : `HACKATHON.md`, `docs/DONNEES.md`, la carte des process, `lecons.md`, le rapport de la vague 1, les réponses du jury.
Sortie : idée choisie et écrite, étape 3 de `kaoly-lancement` lancée.

## Étape 1 · 12 idées en 4 familles (6 min)

- Évident (3) : ce que tout le monde fera. On l'écrit pour l'écarter ou le dépasser.
- Améliorer l'évident (3) : la même idée, 10 fois mieux sur un point.
- Changer d'angle (3) : autre utilisateur (l'employé de terrain, le client de l'entreprise), autre moment, autre échelle.
- Audacieux (3) : ce qu'aucun jury n'attend, mais qu'on peut défendre.

Pour chaque idée : une phrase, son wow en une ligne, sa valeur P (part des équipes qui y penseront, de 0 à 1), et la piste de la grille qu'elle sert :
- capture terrain : l'information est saisie là où le travail se fait (voix, photo, téléphone) ;
- mémoire d'entreprise partagée : ce qui vit dans une tête ou un fichier devient une source reliée et réutilisable ;
- nouvelle boucle de communication : la bonne information va à la bonne personne au bon moment ;
- nouvelle source de revenus : les données font gagner de l'argent, pas seulement du temps.

Pistes à dépasser, prévues dès la veille :

| Piste | P estimée | Statut |
|---|---|---|
| Chatbot « pose une question à tes données » (RAG) | 0,8 | Socle au mieux, jamais l'angle |
| Tableau de bord plus un agent qui traite un type de document | 0,5 | Seulement s'il est 10 fois mieux sur un point |
| Agent sur un process précis : file d'approbation, journal relié aux sources, compteur d'heures et d'euros | 0,25 | Cœur solide, colle à la méthode de Kaoly |
| Capture terrain : un employé dicte 10 secondes, l'info devient une donnée structurée qui lance le bon workflow | 0,15 | Candidat wow |
| Revenu caché dans le dataset : clients dormants, relances, ventes additionnelles | 0,2 | Candidat wow, parle à Leadbay |

Ces P sont des estimations de la veille. Corrige-les avec le brief et la vague 1.

## Étape 2 · Filtre anti-consensus (2 min)

1. Une idée avec P supérieur à 0,3 ne peut pas être notre angle principal. Elle peut rester dans le cœur.
2. Moins de 3 idées restent : génère 5 à 8 idées de plus avec l'étape 3.

## Étape 3 · Un seul mouvement, à fond (si besoin, 5 min)

Choisis un seul mouvement, selon le blocage. Va au bout avant d'évaluer.
- Le brief impose un cadre : recadrage. Change le verbe (réduire devient supprimer, déplacer, rendre inutile), l'utilisateur ou l'échelle. Écris 3 reformulations.
- Rien ne se voit au-delà de l'évident : provocation. Pose une phrase absurde (« Po : le formulaire se remplit tout seul »). Extrais le principe utile.
- Le problème n'est décrit qu'avec le vocabulaire du secteur : analogie structurée. Liste les acteurs et leurs relations. Trouve un domaine lointain de même structure (triage aux urgences, contrôle aérien, gestion de stock en flux tendu). Prends sa méthode nommée. Transcris-la.
- Chaque idée bute sur une contrainte : jeu de contraintes. Supprime-la, ou ajoute une contrainte forte (« sans écran », « en 10 secondes », « depuis le téléphone »). Garde ce que la version sans contrainte révèle.

Test du mouvement : l'idée serait-elle sortie sans lui ? Si oui, il n'a pas pris. Pousse plus fort, ou change de mouvement en disant pourquoi.

## Étape 4 · Test de mise à feu (2 min)

Une idée passe si les 4 réponses sont « oui » :
1. Elle tient en une phrase qu'un juré peut répéter.
2. Elle a un wow montrable en 30 secondes, en ligne, sur le vrai dataset.
3. Elle se construit en 4 h de build à deux, avec nos agents.
4. Kaoly pourrait l'installer lundi chez une autre PME : outils branchés en lecture seule, seuil d'approbation, journal.

## Étape 5 · Notation (5 min)

| Idée | Démo en direct /35 | Valeur mesurable /30 | Créativité /25 | Schéma et code /10 | P | Risque de build |
|---|---|---|---|---|---|---|

Note chaque idée comme le ferait le jury. Classe-les. Montre les 3 premières, une phrase chacune.
La meilleure combinaison : un cœur solide qui répond exactement au cas, plus un angle qui le rend mémorable.
Une idée surprenante mais indémontrable devient une phrase « et ensuite », jamais le cœur.

## Étape 6 · Choix (5 min, les humains)

- Oscar et Amdy choisissent ensemble. L'agent ne choisit pas.
- Le wow : l'agent propose 2 ou 3 options, les humains choisissent.
- Écris l'idée choisie, le plus précisément possible : phrase, utilisateur, problème, wow, parcours, chiffre visé, langue de l'interface.
- Colle-la à l'étape 3 de `kaoly-lancement`, avec la transcription de la discussion. Annonce l'idée dans le Tableau.

## Garde-fous

- Seulement le dataset de l'événement. Pas de donnée personnelle réelle ajoutée.
- Le wow ne dépend pas d'un service qui peut tomber pendant la démo, ou il a un repli enregistré.
- Pas d'outil nouveau le jour J, sauf l'API d'un modèle déjà testée la veille.
- Si on écarte la piste suggérée par l'entreprise : dis pourquoi, avec respect. Montre ce qu'on garde de sa demande.
