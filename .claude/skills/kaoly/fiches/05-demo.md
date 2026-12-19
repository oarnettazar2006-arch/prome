# Fiche 05 · Démo, gel et vidéo

But : une démo en ligne qui marche à chaque fois et montre le wow tôt, plus une vidéo qui vend le produit au tour 1.
Entrée : `docs/DEMO.md` (script écrit à l'étape 3 du lancement), `PROJET.md`, l'app en ligne.
Sortie : parcours de démo écrit, checklist cochée, vidéo en ligne et liée dans le README.

## Étape 1 · Couper le périmètre (dès 14h00)

1. Écris la fonction qui prouve la promesse. Une seule.
2. Classe chaque autre élément : il marche en ligne, il est simulé et annoncé, ou il sort de la démo.
3. Ce qui ne marche pas en ligne sort de la démo. « Ça marche en local » ne suffit pas.

## Étape 2 · Vérité à l'écran

- Pas de score ni de chiffre inventé.
- Un bandeau « données simulées » sur tout écran simulé.
- L'app dit « je ne sais pas » quand elle ne sait pas, et montre sa source quand elle sait.

## Étape 3 · Parcours de démo

- Le wow arrive dans les 30 premières secondes.
- Trois scénarios, tous sur le dataset de l'événement :
  - spectaculaire : le wow ;
  - difficile tenu : une exception réelle du dataset que l'app traite bien, ou envoie en approbation ;
  - honnête : l'app dit « je ne sais pas » ou refuse une instruction cachée dans un document (fiche 10).
- Chiffre le wow : avant et après, en temps ou en euros, avec sa source.
- Écris le parcours clic par clic dans `docs/DEMO.md`.

## Étape 4 · Gel (15h30)

- Après 15h30 : seulement des corrections, le polish du parcours, la sécurité, le README et la vidéo.
- Plus aucune nouvelle fonction, même petite.

## Étape 5 · Vidéo pour le tour 1 (16h00 à 16h20)

- Contenu : le parcours de l'étape 3, sans temps mort, 60 à 120 s. Le wow dans les 10 premières secondes. Fin : le chiffre et l'URL.
- Script : écrit avant d'enregistrer, environ 130 mots par minute. Une phrase par écran.
- Enregistrement sur Mac : Cmd + Maj + 5, « Enregistrer une partie de l'écran », Options, micro activé. Teste le micro avant.
- Navigateur en plein écran, zoom entre 110 et 125 %, notifications coupées (mode Concentration).
- Montage : couper les débuts et fins dans QuickTime (Cmd + T).
- Mise en ligne : YouTube en « non répertoriée », lien en haut du README. Option : glisser la vidéo dans un commentaire d'issue GitHub donne un lien qui s'affiche dans le README, si elle pèse moins de 10 Mo (compresser avant si besoin).
- C'est aussi la vidéo de secours de la finale.

## Étape 6 · Checklist avant chaque passage (tour 1 à 17h10, finale à 19h00)

- [ ] URL de production ouverte et déjà chargée une fois. `node scripts/prod.mjs` affiche OK.
- [ ] Zoom du navigateur entre 110 et 125 %. Plein écran.
- [ ] Notifications coupées : Mac, téléphone, Slack, WhatsApp.
- [ ] Données de test retirées, données de démo en place.
- [ ] Vidéo de secours ouverte dans un onglet.
- [ ] Wi-Fi testé. Partage de connexion du téléphone prêt.
- [ ] À 17h10 : on reste à la table, ordinateur ouvert sur l'app, pour les jurés qui passent.

## Règles

- On répète la démo à chaque répétition du pitch (fiche 07).
- Pendant la démo : une personne clique, l'autre parle. Décidé à l'avance.
