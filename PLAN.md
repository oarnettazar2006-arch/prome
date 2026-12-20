# PLAN.md · jalons et tâches

Une partie par personne. Chacun modifie seulement sa partie (une tâche cédée : voir `AGENTS.md`, partie 2).
Statut : « à faire » ou « fini ». « Fini » s'écrit dans la PR qui fusionne la tâche. « En cours » = une PR ouverte.
Le code d'une tâche est écrit ici avant de la commencer. Deux tâches n'ont jamais le même code.
Les jalons changent seulement avec l'accord des deux.

## Jalons

- 12h15 · plan commun fusionné
- 13h15 · appel, propositions et brief fusionnés
- 14h30 · **première mise en ligne sur Vercel, au plus tard**
- 15h00 · parcours complet en ligne, première répétition
- 15h30 · relecture du code et sécurité par un agent neuf
- 16h00 · gel des fonctions
- 16h45 · vidéo en ligne, README complet
- 17h00 · revue de code à deux (fiche 07)
- 17h15 · soumission BuilderBase
- 17h30 · limite officielle
- 17h35 · tour 1 : à la table, app ouverte, Mac allumé et branché
- 19h00 · finale

## Rôles (confirmés à 11h33)

- Zone Moteur : Oscar. Zones Interface et Récit : Amdy.
- Parle pendant la démo : à décider. Clique : à décider. Avant 16h00.

## Reprise

- Si l'un de nous ne livre plus : l'autre reprend sa zone, et on coupe ses tâches les moins rentables.
- En retard, on coupe dans cet ordre : photo de la plaque, « tant que tu es là », compte rendu à la voix, leçons tirées des corrections (on garde les règles déjà testées).
- On ne coupe jamais : l'appel, le secours sans Mac, la mise en ligne.

## Oscar · moteur

### O00 · Mise en ligne sur Vercel · cédée à A · en ligne depuis 12h49
Bloquée par : - · Critère : démo 35 · Infos manquantes : jeton Vercel, pour la mise en ligne automatique
- [x] Amdy : projet Vercel créé par la ligne de commande, première mise en ligne (https://prome-plum.vercel.app)
- [ ] Oscar : jeton et identifiants du projet rangés dans les secrets GitHub, en privé
- [ ] Chaque fusion sur `main` part en ligne par la CI
- [x] Adresse dans `AGENTS.md`, partie 11, puis `node scripts/prod.mjs`

### O01 · Données préparées et client de l'API · fini · 12h30
Bloquée par : - · Critère : démo 35 · Infos manquantes : -
- [x] Script qui lit `data/`, retire les 326 doublons et réunit Paris et Lyon
- [x] Petits fichiers pour l'app : clients, machines, visites, pièces, stocks, techniciens
- [x] Les routes prêtes à l'emploi côté écran : faites dans O17 (`frontend/lib/client/`)
- [x] Types de l'API (`frontend/lib/api/types.ts`) et lecture typée (`frontend/lib/data/index.ts`), testées par `npm --prefix frontend run test:data`

### O02 · Essai des modèles locaux · fini
Mesuré le 19.12 entre 11h46 et 11h53 sur le Mac d'Oscar (M4, 16 Go).
- [x] Transcription d'un appel de 18 s, avec du bruit : 1,5 s (Whisper large-v3-turbo)
- [x] Fiche remplie par `ministral-3` 3b : 3 s, machine et marque justes dans 10 appels écrits sur 10. Le 8b était plus lent et moins juste : écarté
- [x] Cas semblables avec bge-m3 et ChromaDB : 62 % de bonne pièce dans les 3, contre 60 % par le calcul simple du matin. Depuis la boucle (O07), plus de gain net : ils servent à retrouver des pannes dites autrement (O14)
- [x] Vraie voix d'Oscar : 3 appels sur 3 justes, 3 s chacun, dont un de loin
- [ ] Même essai dans l'amphi, avec d'autres voix (Amdy)

### O03 · Appel, fiche et gravité, sur le Mac ou en ligne · fini · 13h15
Bloquée par : O01 · Critère : démo 35 · Infos manquantes : -
- [x] Service local `mac/` : transcription, fiche, cas semblables. Aucune API payante
- [x] Sans le Mac : la fiche est calculée en ligne par des règles, depuis le texte du micro du navigateur
- [x] Client et machine retrouvés, case vide et question si doute
- [x] Gravité avec ses raisons, d'après la procédure de Brévane
- [x] Fiche qui se remplit pendant l'appel (`enCours`), étapes mesurées (`etapes`)
- [ ] Essai dans l'amphi, avec d'autres voix (Amdy)

### O04 · Propositions : pièces, endroit, technicien · fini · 14h00
Bloquée par : O01 · Critère : valeur 30 · Infos manquantes : -
- [x] 3 pièces à vérifier, d'après les cas semblables
- [x] Où elles sont : magasin, camion d'un collègue, autre site
- [x] Technicien : présent ce jour, pièce à bord, niveau

### O05 · Brief du technicien et information manquante · fini · 14h30
Bloquée par : O01 · Critère : créativité 25 · Infos manquantes : -
- [x] Qui est venu, pour quoi, ce qui a été changé
- [x] Une seule demande : l'information qui manque le plus

### O06 · Tunnel, secours Claude et voyant · fini · 14h15
Bloquée par : O03 · Critère : démo 35, créativité 25 · Infos manquantes : quatre variables à poser sur Vercel (`mac/README.md`)
- [x] Le site passe par le Mac s'il répond, sinon par Claude, sinon par des règles simples
- [x] Tunnel à adresse fixe, secret partagé, une seule porte exposée
- [x] Voyant toujours vrai : « Mac » ou « Cloud », et qui a lu le texte
- [x] Dépense comptée et plafonnée
- [x] Dossiers acceptés partagés avec le téléphone, et Mac réservé à la scène
- [x] Essai sans Internet sur une seule machine, par l'adresse du réseau local
- [ ] Le même essai avec l'ordinateur d'Amdy

### O07 · Boucle d'apprentissage et journal · fini · 14h45
Bloquée par : O04 · Critère : créativité 25, code 10 · Infos manquantes : -
- [x] Une leçon apprend sur l'année 1 et passe l'examen sur l'année 2
- [x] Verdicts : gardée, rejetée, pas assez de cas. Les six garde-fous d'Amdy
- [x] Règles déjà testées, recalculées par l'app, y compris les rejetées
- [x] Courbe sur 24 mois
- [x] Prome cherche seul sur l'année 1, une leçon gardée sert aux propositions

### O08 · Relecture et sécurité · fini · 16h00
Bloquée par : - · Critère : code 10 · Infos manquantes : -
- [x] Un agent neuf pour chaque gros morceau : la boucle, l'appel, le tunnel. Défauts corrigés, attaques rejouées
- [x] Un dernier agent neuf relit l'ensemble
- [x] Chaque route demande son droit, un test échoue sinon. Celles qui reçoivent des données bornent le débit et la taille

### O09 · Décision de la présidente · fini · 13h30
Bloquée par : O01 · Critère : valeur 30 · Infos manquantes : -
- [x] Liste de pièces choisie sur l'année 1, effet mesuré sur l'année 2
- [x] Trois chiffres honnêtes : idéal, avec les ruptures réelles, prudent
- [x] Recalculée par l'app, aucun résultat écrit en dur

### O10 · « Tant que tu es là » · fini · 14h00
Bloquée par : O05 · Critère : créativité 25 · Infos manquantes : -
- [x] La machine la plus fragile du même client, citée dans le brief

### O11 · Plusieurs techniciens proposés · fini · 13h00
Demandée par Amdy (A), acceptée par Oscar à 12h10 · Critère : valeur 30 · Infos manquantes : -
- [x] `options` dans `POST /api/propositions` : pièce à bord, habitude, niveau, une seule conseillée
- [x] Mêmes filtres que le conseillé, une carte par personne, jamais de taux ni de mot de réussite
- [x] `etapes` dans cette route (O14)
- [ ] Duo : plus tard, aucune donnée ne dit si cela marche

### O12 · Compte rendu dicté · fini · 14h00
Bloquée par : O03 · Critère : démo 35, créativité 25 · Infos manquantes : -
- [x] Une phrase du technicien devient un compte rendu, qu'il valide (`POST /api/comptes-rendus`, `statut: a_valider`)
- [x] La pièce retrouvée par la machine, la durée comprise, rien d'inventé : chaque mot du modèle se retrouve dans la dictée, sinon `null`

### O13 · Essai complet de la scène · fini · 15h00
Bloquée par : - · Critère : démo 35, code 10 · Infos manquantes : -
- [x] Une commande joue toute la scène, en local ou en ligne : `npm --prefix frontend run scene -- --url <adresse>`
- [x] Les tests du moteur tournent dans la CI
- [x] La scène passe en entier, avec le Mac puis sans lui : 14 étapes et 13 étapes

### O14 · Pannes semblables dans les propositions · fini · 14h30
Bloquée par : O06, O07 · Critère : créativité 25, démo 35 · Infos manquantes : -
- [x] Le Mac retrouve les pannes passées par le sens, des règles vérifient. Sans lui, les règles travaillent seules
- [x] 3 pannes montrées avec leur source, sans note, sans changer les 3 pièces
- [x] Mesuré sur 40 phrases écrites à l'aveugle : 37 avec le Mac et les règles, 35 avec les règles seules, 30 avec le Mac seul
- [x] `etapes` et limite de débit sur les routes de calcul

### O15 · L'appel solide · fini · 14h00
Bloquée par : O03 · Critère : démo 35, code 10 · Infos manquantes : -
- [x] Une question plutôt qu'un mauvais client : nom entier, ville connue ou non, machine nommée
- [x] Gravité : températures, négations, simples questions, danger et blessés
- [x] Un texte piégé ne bloque plus l'app
- [x] 40 phrases écrites avant le code, et tout le fichier clients, passés dans les tests
- [ ] Essai dans l'amphi, avec d'autres voix (Amdy)

### O16 · Le harness : ce qui entoure le modèle · fini · 14h30
Bloquée par : O06, O15 · Critère : code 10, valeur 30, créativité 25 · Infos manquantes : -
- [x] Les outils : une liste, les lignes comptées, les outils prévus jamais présentés comme branchés
- [x] Les droits : chaque route demande avant d'agir, un test échoue si une route sort de la liste
- [x] Les contrôles : chacun relié à sa fonction et à son test
- [x] L'examen permanent : 60 cas écrits à la main, dans la CI et dans `GET /api/harness`, échecs compris
- [x] Les refus visibles dans l'appel (`refus[]`) : ce que le modèle proposait, et pourquoi le code l'a écarté
- [x] Les trois défauts trouvés par l'examen, corrigés sans changer une réponse attendue : durées soustraites, machine qui lâche, pièce manquante à commander
- [x] Les refus visibles dans le compte rendu, et chaque ligne sur Claude, le Mac et les dossiers reliée à son test

### O17 · Du micro à la fiche, prêt à afficher · fini · 14h20
Bloquée par : O03, O04, O05, O07, O12 · Critère : démo 35, code 10 · Infos manquantes : -
- [x] `useAppel` : micro, envoi toutes les 3 s, raccroché, propositions (`docs/CLIENT.md`)
- [x] Sans le Mac, même au milieu de l'appel : le micro du navigateur prend le relais, ou un texte tapé
- [x] `useBrief`, `useCompteRendu`, `useDossiers`, `useLecons`
- [x] L'écoute s'arrête seule avant la limite du Mac (45 s, 2 min pour la scène), et dit pourquoi
- [x] Essayé dans Chrome avec une voix de synthèse, puis avec trois vrais appels enregistrés d'Oscar : 3 sur 3
- [ ] Reconnaissance vocale de Chrome et iPhone : à essayer à la main

### O18 · Le million : où Brévane perd de l'argent · fini · 15h30
Bloquée par : O01, O09, O16 · Critère : valeur 30, démo 35 · Infos manquantes : -
- [x] Quatre fuites comptées deux fois, par deux programmes : 806 596 € de pertes constatées en douze mois, aux tarifs de Brévane
- [x] `GET /api/pertes` : montants, sources, limites, et quoi faire lundi
- [x] La règle de calcul retrouve 97,5 % des 35 002 vraies factures au montant exact
- [x] Pendant l'appel, un contrat échu se voit (`contratEchu`)
- [x] Écran `/direction` : Amdy

### O19 · Le deck de la finale · fini · 15h15
Bloquée par : O18 · Critère : valeur 30, démo 35, créativité 25 · Infos manquantes : -
- [x] Cinq slides en anglais, français en secours, dans `deck/`
- [x] Ouverture sur les 5 560 retours réels de l'année, un point par retour
- [ ] Capture de secours refaite avec l'écran Appel en direct

### O20 · Les chiffres pour le devis · fini · 15h15
Bloquée par : O09, O18, X01 · Critère : valeur 30 · Infos manquantes : qui fournit l'ordinateur après l'essai
- [x] `docs/CHIFFRES.md` : lignes du devis, pièces par camion, sources, limites, phrases à dire
- [x] Devis avec le logo et le nom : Amdy

### O21 · Corrections avant le rendu · fini · 16h45
Bloquée par : A03, X04 · Critère : démo 35, code 10 · Infos manquantes : -
- [x] « Plus de glace à Nanterre » n'est plus compris comme la marque Glacéo
- [x] La ville ne reste plus collée à la panne dans la fiche
- [x] `docs/CHIFFRES.md` : essai à 1 000 €, installation comprise
- [x] Contrôle officiel de rendu : zéro problème

### O22 · La journée du technicien, en vrai · fini · 17h00
Bloquée par : O05, O12, O17 · Critère : démo 35, créativité 25, valeur 30 · Infos manquantes : -
- [x] `/tournee` : prochaine visite, « J'y vais », « J'y suis », brief à écouter ou à télécharger
- [x] Le camion tel que Prome le lit, à corriger ; les pièces posées en sortent après le compte rendu
- [x] Compte rendu dicté ou écrit, photos, validation par le technicien
- [x] « Ask PROME » : un junior demande comment une panne a été réparée, réponse tirée des visites passées
- [x] « Send Charlotte » ouvre sa journée

### O23 · L'agenda de l'équipe · fini · 17h05
Bloquée par : O04 · Critère : démo 35, valeur 30 · Infos manquantes : -
- [x] `/equipe` : qui est où, jusqu'à quand, qui est libre
- [x] « Quand Charlotte finit l'intervention ? » : réponse tirée du planning, avec la visite qui sert de preuve
- [x] Homonymes, prénom absent, ville fausse, demande de note : une question ou un refus, jamais une invention
- [ ] Envoyer la question sur le téléphone : prévu, avec Teams

### O24 · Le dépôt, prêt à être lu · fini · 17h15
Bloquée par : O22, O23 · Critère : démo 35, créativité 25, code 10 · Infos manquantes : -
- [x] `README.md` : une image de l'app, l'essai en 60 secondes, ce que disent les gens contre ce que montrent les fichiers, la suite
- [x] `docs/README.md` : une ligne en anglais par document
- [x] Les réponses « à compléter » et les parties vides ont disparu

### O25 · La question pendant l'appel · en cours · 17h20
Bloquée par : - · Critère : démo 35 · Infos manquantes : l'accord d'Amdy pour `AppelC.tsx`
- [x] Moteur : dès que la panne est dite, ce qui manque est demandé avant le raccroché
- [x] Écran `/appel` : la question s'affiche en grand pendant l'écoute, et part quand le client répond

## Amdy · interface et récit

### A01 · DESIGN.md et composants · fini · 12h15
Bloquée par : - · Critère : démo 35 · Infos manquantes : -
- [x] Direction visuelle (fiche 03 du skill `kaoly`)
- [x] Composants de base, états vide, attente et erreur

### A02 · Fausses données au format de docs/API.md · fini · 12h30
Bloquée par : `docs/API.md` v1 · Critère : démo 35 · Infos manquantes : -
- [x] Appel, propositions, brief et direction, copiés du moteur, sur Crêpes & Co (`EQ-242112`)

### A03 · Écran Appel · fini · 15h00
Bloquée par : A01, A02 · Critère : démo 35 · Infos manquantes : -
- [x] Micro, texte qui s'écrit, fiche qui se remplit, gravité et raisons (`useAppel`)
- [x] Quand Prome doute : une question en grand, et la réponse relance le calcul
- [x] Qui écoute et qui lit l'appel, dit à l'écran
- [x] Champ de texte et deux appels d'exemple, lus par le vrai moteur

### A04 · Écran Planning · fini · 15h00
Bloquée par : A03 · Critère : valeur 30 · Infos manquantes : -
- [x] 3 pièces, où elles sont, 3 techniciens au choix (dans l'écran Appel)
- [x] Accepter en un geste : le dossier part vers la page du technicien
- [x] Corriger une pièce : la règle est testée tout de suite sur les pannes passées

### A05 · Écran Camion, sur téléphone · fini (construit par Oscar, O22) · 17h00
Bloquée par : A02 · Critère : démo 35 · Infos manquantes : -
- [x] Un gros bouton pour écouter le brief, un pour parler
- [x] Lisible à bout de bras, aucun menu

### A06 · Écran « Ce que Prome a appris » · fini · 15h30
Bloquée par : A02 · Critère : créativité 25 · Infos manquantes : -
- [x] Le journal et la courbe lisent le moteur, en tableau
- [x] Dessin de la courbe (A09)

### A07 · Nouveau design des écrans · fini · 14h35
Bloquée par : A01 · Critère : démo 35, créativité 25 · Infos manquantes : -
- [x] Écrans blancs, rail, logo animé, pictogrammes et orbe (`DESIGN.md`)
- [x] Raisonnement de Prome, étape par étape, à côté de chaque décision
- [x] Images de démonstration générées par IA, dites à l'écran

### A08 · Écran « Sous le capot » · fini · 14h50
Bloquée par : O16, A07 · Critère : code 10, valeur 30, créativité 25 · Infos manquantes : -
- [x] `/capot` : l'examen refait à chaque ouverture, les droits, les contrôles et les outils
- [x] Un outil prévu est gris et dit « Prévu »

### A09 · Finitions des écrans : cadre, journal, technicien · fini · 15h20
Bloquée par : A07 · Critère : démo 35, créativité 25 · Infos manquantes : -
- [x] Rail noir, bande en haut, carte au survol du menu (`DESIGN.md`)
- [x] Journal en clair, courbe d'apprentissage interactive
- [x] « Ce que PROME a fait » : grands chiffres, pictogrammes, détail d'une règle au clic
- [x] Technicien sur ordinateur : le téléphone à gauche, « Une visite en 3 écrans » à droite
- [x] Emblème net : plus de fente dans l'enroulement

### A10 · Les choix d'Amdy : technicien, direction, journal, fond · fini · 15h45
Bloquée par : A09 · Critère : démo 35, créativité 25 · Infos manquantes : -
- [x] Technicien : la photo en direct, le matériel à prendre, le compte rendu dicté en trois questions, le matériel utilisé
- [x] Direction : une décision et quatre panneaux, dont « Où part l'argent » (`Pertes`, lu en direct)
- [x] Journal : six cases, un graphique à l'ouverture d'une case
- [x] Fond : image nette en 3840 px sous un vrai grain, posé à la résolution de l'écran

### A11 · Interface en anglais, matériel par groupe, capot en schémas · fini · 16h35
Bloquée par : A10 · Critère : démo 35, créativité 25 · Infos manquantes : -
- [x] Toute l'interface en anglais ; les phrases du moteur traduites à l'affichage (`anglais.ts`) ; l'appel du client reste en français
- [x] Technicien : photo de la pompe dans le viseur, un pictogramme par groupe de matériel, dictée du rapport plus rapide
- [x] `/capot` : schémas interactifs, le détail au clic, page plus courte

### A12 · Appel en table de décision, graphiques au style choisi · fini · 16h50
Bloquée par : A11 · Critère : démo 35, créativité 25 · Infos manquantes : -
- [x] `/appel` : un appel d'exemple en un clic, trois techniciens comparés critère par critère, binôme mentor et second (proposition C, choisie par Amdy)
- [x] Graphiques : traits fins et grand chiffre clé (mélange des propositions A et C), dans le journal et la direction

### A13 · Bouton FR/EN · fini · 16h55
Bloquée par : A12 · Critère : démo 35 · Infos manquantes : -
- [x] Un bouton FR/EN sur l'accueil et sur chaque écran (demande d'Amdy, 16h20) ; l'anglais reste la langue par défaut
- [x] En FR, l'écran reprend la phrase française du moteur et un lexique par écran (`frontend/components/prome/fr/`) ; un texte inconnu reste en anglais

### A14 · Table d'appel en mots, envoyer quelqu'un d'autre · fini · 16h58
Bloquée par : A13 · Critère : démo 35 · Infos manquantes : -
- [x] Chaque case de la table dit le fait en mots (« Free », « Same site »), et « Not stated » quand le moteur ne dit rien (demande d'Amdy, 16h39)
- [x] Un lien « Send someone else » ouvre la décision pour écrire un autre nom : le moteur ne compare que trois personnes

### A15 · Appel d'exemple à deux voix · fini · 16h59
Bloquée par : A14 · Critère : démo 35 · Infos manquantes : -
- [x] Le premier appel d'exemple fait entendre le service client, puis le client (demande d'Oscar, 16h48)
- [x] Le moteur rend la même fiche et la même gravité avec une ou deux voix

### A16 · Fond rouge et rond de PROME dans Safari sur iPhone · fini · 17h15
Bloquée par : A15 · Critère : démo 35 · Infos manquantes : -
- [x] Le grain a son propre calque : Safari sur iPhone le peignait en gris par-dessus la photo (vu par Amdy sur son iPhone)
- [x] Le rond de PROME reste rond sur `/appel`

### A17 · Le menu ouvre la journée du technicien et l'équipe · fini · 17h15
Bloquée par : O22, O23 · Critère : démo 35 · Infos manquantes : -
- [x] « Technician » ouvre `/tournee?tech=E084`, et « Team » ouvre `/equipe`, depuis l'accueil et le menu (demande d'Oscar, 17h03)
- [x] `/technicien` sans machine ouvre la journée de Lucas : l'app iPhone y arrive sans nouvel envoi

### A18 · Français par défaut · fini · 20/12
Bloquée par : A13, A17 · Critère : après le hackathon · Infos manquantes : -
- [x] Le site s'ouvre en français, titres d'onglet compris ; le bouton passe en anglais et l'onglet garde ce choix (demande d'Amdy, 20/12)
- [x] `/equipe` et `/tournee` ont leur lexique ; les phrases collées ensemble par un écran se traduisent une par une
- [x] Les mots français attendent que React ait repris la page : plus d'erreur d'hydratation sur un appareil lent
- [x] Lint, build et écrans vérifiés sur la version de production ; mise en ligne juste après la fusion (accord d'Amdy, 20/12)

### A19 · Plus d'anglais quand le serveur se réveille · fini · 20/12
Bloquée par : A18 · Critère : après le hackathon · Infos manquantes : -
- [x] Première visite après une pause, page du moteur : le visiteur lit « PROME ouvre la page… », puis le français, jamais l'anglais
- [x] Vérifié sur la version de production avec un serveur ralenti de 4,5 s, à 1280 et 390 px ; l'ancien réglage montrait 2 s d'anglais

### X01 · Script, prix et contrat · fini · 15h55
Bloquée par : - · Critère : démo 35, valeur 30 · Infos manquantes : langue du pitch
- [x] Le juré joue l'appel lui-même : le QR code du deck ouvre `/appel` (X10), à la place d'une carte
- [x] Contrat d'une page avec un prix et sa justification (`docs/CONTRAT.md`)
- Non fait : le coût par appel reste « à mesurer » dans `PROJET.md`

### X04 · Devis d'une page en anglais, essai à 1 000 € · fini · 15h55
Bloquée par : O19 · Critère : valeur 30 · Infos manquantes : validité, paiement, ordinateur de l'IA après l'essai
- [x] `docs/devis-prome-en.pdf`, une page A4, à imprimer
- [x] Essai à 1 000 €, installation comprise : contrat, projet et script de démo
- [x] `/appel` ne déborde plus à 375 px

### X05 · Phrases et chiffres corrigés · fini · 15h00
Bloquée par : - · Critère : valeur 30 · Infos manquantes : -
- [x] Les phrases signalées par Oscar à 14h32 et 14h37 : machine jamais vue, pompe de vidange, type de pièce
- [x] Après un clic, l'écran ne dit plus qu'une décision est enregistrée

### X06 · Le deck : billets, boucle et gains · fini · 16h05
Bloquée par : O19 · Critère : démo 35, valeur 30, créativité 25 · Infos manquantes : -
- [x] Ouverture : 5 560 billets, un par vrai retour, qui tombent à leur date et s'empilent par mois
- [x] Nouvelle slide après la démo : la boucle d'apprentissage, 22, 57, puis 71 fois sur 100
- [x] Ce qui revient à Brévane : 520 heures, puis les euros face au prix de Prome
- [x] Fond 4K du site, logo en haut à droite, et une dernière slide pour les questions
- [x] Essai à 1 000 €, installation comprise, comme dans le devis et le contrat
- [x] Les fonds vont jusqu'aux bords de l'écran, quelle que soit sa forme

### X07 · QR code de l'application dans le deck · fini · 16h20
Bloquée par : X06 · Critère : démo 35 · Infos manquantes : ouverture du lien TestFlight
- [x] Dernière slide : un QR code ouvre le site, rien à installer
- [x] Celui de l'app iPhone est prêt ; la touche Q l'affiche quand TestFlight accepte les testeurs

### X02 · README et schéma des agents IA · fini · 16h15
Bloquée par : parcours complet en ligne · Critère : code 10 · Infos manquantes : -
- [x] Fiche 09 du skill `kaoly`

### X08 · README aligné sur les écrans, étiquettes justes · fini · 16h35
Bloquée par : A11, X02 · Critère : code 10, démo 35 · Infos manquantes : -
- [x] Le README décrit ce que le téléphone montre vraiment
- [x] Journal et capot : « live calculations », car le moteur calcule à chaque ouverture

### X09 · Photo et dictée d'exemple dites comme telles · fini · 16h45
Bloquée par : A11 · Critère : démo 35 · Infos manquantes : -
- [x] Téléphone : « Example » remplace « Live » sur la photo générée par IA
- [x] Dictée : « Example dictation, played » remplace « PROME is listening »
- [x] README : les noms des boutons du nouvel écran d'appel

### X10 · Le QR code du deck ouvre l'appel en direct · fini · 16h50
Bloquée par : X07 · Critère : démo 35 · Infos manquantes : -
- [x] Le code ouvre `/appel` : chacun joue un vrai calcul sur son téléphone (proposé par Oscar, choisi par Amdy)
- [x] Le texte sous le code, la notice et le PDF suivent

### X11 · README : l'exemple enregistré a sa vraie adresse · fini · 17h15
Bloquée par : O24, A17 · Critère : démo 35 · Infos manquantes : -
- [x] « Real or simulated » : lien complet vers le premier écran, car `/technicien` seul ouvre maintenant la journée
- [x] Les portraits de `/tournee` sont dits faits par IA
- [x] Étape 3 de « Try it » : 122 réparations, le chiffre que l'écran affiche sur cette machine (560 sans la marque)

### X03 · Démo en images et soumission · en cours · 17h15
Bloquée par : X01, X02 · Critère : démo 35 · Infos manquantes : -
- [x] Page de démo en images, `docs/captures/README.md`, à la place de la vidéo (choix d'Amdy, 16h13)
- [ ] `python3 scripts/check_submission.py --url <adresse en ligne>`
- [ ] Les 5 éléments sur BuilderBase
