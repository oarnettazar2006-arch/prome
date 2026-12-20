# PROME : Design System & Directives UI/UX

> **Usage :** Ce document sert de référence unique pour générer les interfaces de **PROME** (Brévane).
> **Principe absolu :** PROME n'est **jamais** une interface de chat. Chaque écran affiche **une décision à la fois** : la phrase d'abord, ce que PROME a lu sur le côté, puis les actions humaines. La preuve, le suivi et la règle attendent derrière « Détail ».
> **Mise à jour du 19/12 à 14 h 10 (choix d'Amdy) :** écrans blancs, titres en Barlow Condensed, texte en Inter, pictogrammes de la banque Tressée, matière Origine réduite aux bords, orbe quand PROME écoute, cheminement de PROME visible à côté de chaque décision. Les parties 1, 3, 4, 5 et 6 sont à jour.

---

## 1. Identité & Direction Artistique

* **Nom :** PROME (pour Brévane)
* **Positionnement visuel :** Industriel, précis, sobre et ultra-lisible. Fait le pont entre le terrain (gants, lumière forte, un seul gros bouton) et le bureau (preuves chiffrées, décisions rapides).
* **Écrans blancs :** c'est une application de travail. Le fond est blanc (`#FFFFFF`), le texte est encre (`#111214`). Une seule teinte de papier (`#F7F5F0`) marque la ligne active.
* **Matière signature (le verre cannelé du logo, en image) :** `frontend/public/brand/fond-origine.webp`, classe `.matiere`.
  * **Deux couches :** une image nette en 3840 px, sans grain, et par-dessus un grain de pellicule en tuile (`/brand/grain.png`, variable `--grain`, fusion `soft-light`). Le grain est posé à la résolution de l'écran : il n'est jamais agrandi ni compressé. Ne jamais remettre le grain dans l'image.
  * À utiliser **uniquement** sur les bords : le rail de gauche des écrans d'ordinateur, la bande haute du téléphone, la bannière de la direction, l'accueil.
  * **Jamais** dans une décision, ni en fond d'écran entier.
  * **Rail et bannière sont collés :** les deux portent la classe `.bande` (`fond-origine-bande.webp`, Origine en miroir, sombre à gauche). C'est une seule image posée sur toute la fenêtre : le rail et la bannière en sont deux découpes, sans couture ni gris au raccord. La bannière donne son décalage par `--bande-x` et `--bande-y`.
* **Orbe (composant `Orbe`) :** une bulle de verre, des rubans de liquide rose braise et prune qui tournent dedans, le nœud blanc pris dans le verre (deuxième référence choisie par Amdy le 19/12, « un peu plus rose »). En CSS seulement. Trois états, jamais d'autre :
  * **Repos :** éteinte, immobile.
  * **Écoute :** le liquide tourne lentement, la bulle gonfle avec la voix (`--niveau`, de 0 à 1).
  * **Analyse :** le liquide tourne trois fois plus vite, sans saut au changement d'état.

  Quand la décision arrive, l'orbe devient l'emblème de la carte par une transition (`view-transition-name: prome-orbe`). Les **vagues sonores** (`Ondes`, six barres rondes) l'accompagnent. Jamais d'orbe pour décorer : elle dit toujours un état réel. Pas de bleu : le rose braise, le prune, le noir et le blanc.
* **Couleur = onglet :** une information importante porte un onglet de 3 px à gauche. Braise pour ce qui attend une décision, vert pour ce qui est appris ou accepté, gris pour le reste. Pas de pastille, pas de boîte.
* **Emblème :** le nœud à cinq brins, tracé depuis le logo (`frontend/public/brand/prome-sprite.svg`, composant `Embleme`). Trois états : fixe ; `enroule` à l'entrée (les brins se révèlent en arc pendant que le nœud vrille) ; `vivant` seulement quand PROME travaille vraiment (une lumière fait le tour du nœud comme un serpent, et chaque brin se soulève à son passage). Le filigrane (emblème géant, coupé par le bord, qui tourne très lentement) vit sur la bannière de la direction.
* **Pictogrammes :** la banque Tressée (16 dessins dans la main de l'emblème, composant `Picto`). Les flèches et chevrons restent ceux de `lucide-react`.

---

## 2. Tokens de Couleurs (CSS / Tailwind)

```css
:root {
  /* Fonds & Surfaces : Mode Sombre (Terrain, Caméra, Journal de nuit, Scène) */
  --bg-obsidian: #0B0B0C;
  --surface-charcoal: #16171A;
  --border-dark: rgba(155, 163, 170, 0.22);

  /* Fonds & Surfaces : Mode Clair (tous les écrans de travail, téléphone compris) */
  --surface-white: #FFFFFF;   /* fond des écrans */
  --papier: #F7F5F0;          /* ligne active, autour du cadre de téléphone */
  --bg-offwhite: #F5F2EB;     /* texte sur la matière et sur le mode sombre */
  --border-light: rgba(17, 18, 20, 0.12);

  /* Neutres & Acier */
  --surface-steel: #9BA3AA;
  --text-muted: #6B7280;

  /* Textes principaux (Contraste > 12:1) */
  --text-ink: #111214;
  --text-frost: #F5F2EB;

  /* Accent Primaire (Signal & Action PROME) */
  --accent-vermilion: #E84524;
  --accent-vermilion-glow: rgba(232, 69, 36, 0.25);

  /* Statuts sémantiques */
  --status-keep: #1E8E5A;     /* Accepter, règle gardée, gain mesuré */
  --status-edit: #D97706;     /* Modifier, pièce probable (71 %), risque moyen */
  --status-reject: #C81E1E;   /* Refuser, règle rejetée, machine critique (56 %+) */
}
```

---

## 3. Typographie

* **Titres & Décisions (« plaque d'atelier ») :** `Barlow Condensed`, Semi-bold (600), en capitales, `26px` à `60px`, interlignage `0.98`. Classe `.titre`. Les grands chiffres aussi (`.chiffre-cle`).
* **Corps & Lecture :** `Inter`, Regular (400) / Medium (500) / Semi-bold (600), `15px` à `20px`, line-height `1.5`. Le mot PROME du logo est en `Inter` 700.
* **Étiquettes (classe `.etiquette`) :** `Inter` Medium, `13px`, en minuscules. Les capitales sont réservées aux titres : pas de petite étiquette en capitales mono.
* **Références & Logs :** `JetBrains Mono` pour les lettres (chemins de fichiers, journal de nuit). **Les chiffres viennent toujours d'Inter** (police `--font-chiffres` placée devant, limitée aux dix chiffres) : jamais de zéro pointé.
* **Règle numérique :** `font-variant-numeric: tabular-nums;` sur les chiffres alignés en colonne (preuves, tableaux, journal). Les titres et les grands chiffres restent en chiffres proportionnels.

---

## 4. Composant Maître : La Carte de Décision

Tous les espaces partagent la même structure de données et le même composant visuel :

```ts
type Decision = {
  salle: string;
  espace: 'service_client' | 'technicien' | 'logistique' | 'direction';
  contexte: Array<{ label: string; docId: string }>;
  detection: string;
  preuves: Array<{ texte: string; valeur?: string }>;
  recommandation: string;
  gain?: string;
  gain_type?: 'mesure' | 'estime';
  suivi: string;
  statut: 'en_attente' | 'acceptee' | 'modifiee' | 'refusee';
  raison_du_refus?: string;
  regle_source?: string;
  effet_mesure?: string;
};
```

### Anatomie visuelle de la carte
* **Pas de conteneur :** la décision est posée sur la page blanche. Ni bordure, ni carte dans une carte.
* **En-tête :** l'emblème, puis « PROME propose » en étiquette braise (ou le statut : Acceptée, Modifiée, Refusée), l'espace et l'horodatage.
* **Ordre de lecture (fixe) :**
  1. **Contexte :** les documents sources en étiquettes soulignées en pointillé (`EQ-242112`, `Crêpes & Co`, `Sans contrat`). Un clic montre le document.
  2. **Détection :** 1 phrase courte. Onglet `3px solid #E84524` si panne répétée critique.
  3. **La phrase :** la première phrase de la recommandation, en `.titre`. Elle s'agrandit quand elle est courte. Le reste suit en texte.
  4. **Impact :** un grand chiffre, puis **Mesuré** ou **Estimé** en étiquette, et la phrase qui dit ce qu'il compte.
  5. **Comment PROME a réfléchi (composant `Cheminement`) :** sur le côté, un fil avec une ligne par vraie étape, dans l'ordre : ce qu'il a lu (lignes et millisecondes mesurées par le moteur), la leçon appliquée (point vert), la panne répétée (point braise), ce qu'il a comparé (ouvrable, l'option retenue marquée), puis la proposition. Pendant un appel les étapes arrivent une à une. Rien n'y est inventé : ce que le moteur n'a pas mesuré n'a pas de chiffre.
* **Quatre gestes qui ne se ressemblent pas (Human-in-the-loop) :**
  * **Accepter** : bouton plein vert (`#17794B`), large, avec une flèche.
  * **Modifier** : bouton contour encre, avec un crayon.
  * **Refuser** : texte souligné. **Comportement obligatoire :** ouvre un champ rapide « Pourquoi ? » pour que PROME apprenne du refus.
  * **Détail** : étiquette avec chevron. Ouvre la preuve chiffrée, le suivi et la règle.
* **Après le clic :** « Après ta décision », derrière un onglet de la couleur du statut. La même phrase part dans la cloche.
* **La cloche (composant `Notifications`, barre haute) :** ce que PROME a appris ou retenu, au moment où ça arrive. Une nouveauté descend sous la barre quelques secondes (onglet vert : appris ou retenu ; onglet ambre : à tester), puis attend dans la liste. Exemple : « Une leçon a servi sur cet appel ». Les textes viennent du moteur.
* **Bouton Micro flottant :** toujours accessible sur chaque espace (rond encre, pictogramme micro en braise, label : *« Dis ce que tu veux faire »*). Un clic ouvre le micro : l'orbe suit la vraie voix, mesurée dans le navigateur. Rien n'est enregistré ni envoyé tant que le moteur n'est pas branché, et l'écran le dit.

---

## 5. Spécifications des 4 Écrans

### Cadre des écrans d'ordinateur (composant `Coquille`)
* **Rail de gauche, 72 px, noir (`bg-obsidian`) :** l'emblème (retour à l'accueil), puis un pictogramme « Tressée » et son nom par espace prêt. L'espace courant est une tuile blanche avec un tiret braise. Au survol ou au focus, une carte sort à droite du rail : vignette en matière avec le pictogramme, nom de l'espace en `.titre`, à quoi il sert, son format.
* **Bande haute, 64 px, en matière (`.bande`) :** elle monte jusqu'en haut de l'écran. Dedans : le titre de l'écran en petit `.titre` blanc, le rôle à côté, et à droite une capsule blanche avec « Données simulées » (toujours visible), la cloche et le portrait.
* **Sous la bande :** des panneaux à fond perdu, séparés par des filets (`border-trait`). Pas de carte arrondie, pas d'ombre.
* **Un écran d'ordinateur tient dans 1512 × 860 sans défilement.** Le détail s'ouvre au clic (`.pliant`, panneau, tiroir).
* Sur téléphone, le rail se couche et devient la bande du haut.

### Accueil
* **Plein écran, sans défilement :** le fond « Origine » sur toute la fenêtre (image nette en 3840 px sous le grain en tuile), sans animation de fond. Le logo et le mot PROME en très grand.
* **En haut :** la version à gauche, « Par Amdy et Oscar » à droite.
* **En bas :** la phrase du pitch en `.titre` (*« Chaque panne rend Brévane plus intelligente. Aujourd'hui, elle l'oublie. »*), une phrase qui dit la boucle, puis uniquement les espaces prêts, chacun sous un tiret braise, avec son temps de la boucle (Écouter, Agir juste, Décider, Apprendre).

### A. Service client & Planning (Desktop, blanc)
* **Une table de décision (composant `AppelC`, choix d'Amdy du 19/12 parmi trois propositions) :** tout l'écran sert la décision, l'appel n'est qu'une bande.
  * **En haut, la bande d'appel :** petite orbe, durée, la phrase du client mot à mot (en français, telle qu'entendue), puis la fiche sur une ligne avec ses pictogrammes (client, machine, panne, gravité). Un appel d'exemple se lance en un clic : le téléphone sonne, PROME décroche seul, la phrase part au vrai moteur.
  * **Au centre, la table :** une colonne par technicien (portrait, prénom, un mot), une ligne par critère lu dans les raisons du moteur. Une case pleine porte un trait encre et, s'il existe, le chiffre du moteur avec sa source. Une case vide veut dire « le moteur ne le dit pas », jamais « non ». La colonne conseillée porte un filet braise et « Advised ».
  * **En bas :** un seul grand bouton, « Send <prénom> », qui suit la colonne choisie. Refuser et corriger restent discrets.
  * **Le cheminement de PROME** s'ouvre au clic, à droite. Il ne s'affiche pas d'office.
* **Le binôme (mentor et second) :** proposé seulement quand la panne se répète. Il se construit avec les faits du moteur, et la règle s'écrit comme une règle maison. Le moteur ne calcule pas de binôme et n'enregistre que le premier technicien : l'écran le dit en une ligne. Ne jamais écrire que quelqu'un manque d'expérience.
* **L'ancien écran (`AppelScene`, trois zones)** reste dans le dépôt, il n'est plus servi.

### B. Technicien (Mobile, blanc)
* *Note : Si ouvert sur ordinateur, afficher dans un cadre de téléphone centré (`max-width: 430px`).*
* **Cibles tactiles :** Minimum `56px` de hauteur (usage avec gants).
* **Bande haute en matière (94 px) :** l'emblème, le numéro de machine, « Données simulées ».
* **Sur ordinateur :** le téléphone à gauche, « Une visite en 3 écrans » à droite (composant `TechnicienNotice`).
* **Trois écrans, un seul gros bouton noir chacun, collé en bas :**
  1. **Le verdict (`TechnicienVerdict`) :** la photo d'abord. Le viseur vit (repères aux coins, « En direct »), le déclencheur fige l'image avec l'heure de la prise. Puis l'alerte en `.titre`, le nombre de fois en braise (*« Pompe de vidange changée 3 fois »*), et **« Matériel à prendre »** : un pictogramme, la pièce, où la trouver (jamais « la bonne pièce »). Boutons : `Prendre la photo`, puis `Démarrer l'intervention`.
  2. **Le compte rendu (`TechnicienCompteRendu`) :** trois questions dans l'ordre (la cause, le matériel utilisé, le résultat). Le technicien dicte : les mots s'écrivent un à un, la question passe au vert, la suivante s'ouvre. Une réponse trop courte : PROME demande une précision (« Dis-en plus »). Le matériel se coche quand il est dit, le matériel pris en plus s'ajoute à la liste. Bouton final : `Valider le rapport` (jamais « envoyer » : rien ne part).
  3. **Rapport validé :** l'emblème, les trois réponses, le matériel utilisé (prévu ou en plus).
* **Ce qui est joué se dit :** « Image d'exemple générée par IA » sous la photo, « Dictée d'exemple, jouée pour la démonstration » sous le bouton.

### C. Logistique & Direction (Desktop, blanc)
* **Un écran, quatre panneaux (composant `DirectionPanneaux`, choix d'Amdy du 19/12) :** la décision à gauche, en grand ; à droite quatre panneaux fermés, lisibles d'un coup d'œil, qui s'agrandissent au clic.
* **Focus unique :** une seule décision (ex. `environ 10 000 €` de pièces pour les camions de Paris → `environ 300 retours évités`).
* **Les quatre panneaux :**
  * **Le constat :** un chiffre, qui dit s'il est **Mesuré**, **Calculé** ou **Estimé**, avec sa source au clic.
  * **Pourquoi :** le cheminement (la mesure, les kits, la liste d'achat, l'estimation, les limites).
  * **Où part l'argent (composant `Pertes`, lu en direct de `GET /api/pertes`) :** le total ne s'affiche jamais sans son avertissement, et le panneau fermé écrit « pertes constatées, pas ce que PROME rapporte ».
  * **Ce qu'il a appris (composant `Avancement`) :** lu en direct du moteur (`GET /api/apprentissage`), jamais en donnée d'exemple.

### D. Journal de nuit (Grand écran, blanc)
* **Même cadre que les autres écrans :** plus de mode sombre, plus de police à chasse fixe.
* **Six cases (composant `JournalCases`, choix d'Amdy du 19/12) :** une case par règle testée. Les règles gardées passent en tête et prennent plus de place. Une case : un pictogramme, le verdict en mot coloré (« Gardée », « Rejetée », « Pas assez de cas », jamais un badge), l'écart en grand, une ligne, une petite barre.
* **Au clic, on entre dans la case :** elle grandit jusqu'à couvrir la zone. Le graphique d'abord (avant et après le test), l'écart en grand avec sa source, puis « Pourquoi ce verdict » en petit. Retour par le bouton ou Échap, le focus revient sur la case.
* **En tête :** la courbe d'apprentissage (composant `JournalCourbe`) et les idées essayées seul s'ouvrent de la même façon.
* **Tous les graphiques du journal passent par `JournalGraphiques` :** le style choisi par Amdy le 19/12 est un mélange de deux propositions : les marques en traits fins (« Cannelures ») et le chiffre clé en grand au-dessus du graphique (« Atelier »). Le gain est en vert franc, l'avant en gris pâle : jamais le vert collé au noir.

---

## 6. Règles Éditoriales & Garde-fous (Strict)

1. **Aucun score de technicien :** Ne jamais afficher de note ou de pourcentage sur un technicien. Écrire plutôt : *« A l'habitude des machines à glaçons »*.
2. **Vocabulaire exact :** Toujours écrire **« Pièces probables »** (jamais « la bonne pièce »).
3. **Transparence financière :** Toujours distinguer visuellement les gains **Mesurés** des gains **Estimés**.
4. **Rien ne part sans humain :** Aucune action automatique sans clic explicite sur **Accepter**.
5. **Un écran, une idée, un bouton principal :** pas de carte dans une carte, pas de pastille décorative, pas trois boutons de même poids. Si un élément n'aide pas à décider, il passe derrière « Détail ».
6. **Le mouvement dit quelque chose :** l'emblème et l'orbe ne bougent que quand PROME travaille. Un bloc qui arrive monte de 12 px. Trois vitesses seulement : `--rapide` (90 ms, un survol), `--moyen` (180 ms, un bouton), `--lent` (280 ms, un panneau). Une sortie va plus vite qu'une entrée. Un appui se sent (le bouton s'enfonce, le téléphone vibre s'il le peut). Avec « mouvement réduit », tout se fige.
7. **Une seule chose en grand :** sur chaque écran, un élément domine et le reste est petit. Jamais tout à la même taille.
8. **Pictogrammes :** la banque « Tressée » seulement (`Picto`). `lucide-react` sert aux chevrons et aux flèches, rien d'autre.
9. **Une seule barre de progression :** les `Cannelures` (traits fins). Le gain est en vert, plus épais que le reste, pour se voir sur l'encre.
10. **Images générées par IA :** les portraits (`Portrait`) et les photos d'exemple le disent à côté d'elles (« généré par IA, personne fictive »). Jamais présentées comme de vraies personnes ou de vrais lieux.
11. **Ne jamais dire qu'une décision est enregistrée tant qu'elle ne l'est pas :** écrire « Décision prise sur cet écran », pas « PROME retient ».
12. **Un masque qui tourne se recouvre :** un arc animé fait un peu plus d'un tour (390 degrés), sinon une fente d'un pixel reste là où il se ferme (emblème, mode `enroule`).
13. **L'interface s'écrit en anglais dans le code et s'ouvre en français (choix d'Amdy du 20/12).** Les libellés cités en français dans ce fichier sont ceux que le visiteur lit d'abord. Mots anglais fixés, les mêmes que le devis et le deck : *Likely parts*, *Call-out*, *Return visit*, *Van*, *Job sheet*, *Dictated report*, *Simulated data*, *Advised*.
14. **Le moteur répond en français, l'écran traduit.** Ses phrases fixes passent par `en()` (`frontend/components/prome/anglais.ts`) au moment de l'affichage : jamais un chiffre, un nom ni une référence changés, et une phrase inconnue reste telle que le moteur l'a écrite. Ce que dit le client au téléphone ne se traduit jamais.
15. **Chaque groupe de matériel a son pictogramme :** pièces mécaniques (`piece`), électronique (`onde`), outils et fixations (`outil`) ; le lieu aussi (`camion`, `stock`, `alerte` pour « à commander »). Le groupe se lit sur le libellé de la pièce, `piece` par défaut.
16. **Un bouton FR/EN (demande d'Amdy du 19/12, 16h20).** Il est sur l'accueil, sur la bande de chaque écran d'ordinateur et au bout de la barre noire sur téléphone. Le français est la langue par défaut (choix d'Amdy du 20/12, `LANGUE_PAR_DEFAUT` dans `langue-memoire.ts`). Le choix fait au bouton tient dans l'onglet, même rechargé. En FR, l'écran (`frontend/components/prome/Langue.tsx`) remet la phrase française du moteur quand le texte vient de lui, sinon le français d'un lexique par écran (`frontend/components/prome/fr/`). La page reste cachée tant que ses mots français ne sont pas posés, 10 s au plus ; après 0,8 s, « PROME ouvre la page… » le dit. Un texte absent du lexique reste en anglais, et le visiteur le voit : **un texte nouveau s'ajoute dans le lexique de son écran, dans la même PR.** Le titre de l'onglet s'ajoute dans `titres.ts`. `/design`, page interne, reste en anglais.