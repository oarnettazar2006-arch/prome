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
  * À utiliser **uniquement** sur les bords : le rail de gauche des écrans d'ordinateur, la bande haute du téléphone, la bannière de la direction, l'accueil.
  * **Jamais** dans une décision, ni en fond d'écran entier.
  * **Rail et bannière sont collés :** les deux portent la classe `.bande` (`fond-origine-bande.webp`, Origine en miroir, sombre à gauche). C'est une seule image posée sur toute la fenêtre : le rail et la bannière en sont deux découpes, sans couture ni gris au raccord. La bannière donne son décalage par `--bande-x` et `--bande-y`.
* **Orbe (composant `Orbe`) :** une bulle de verre blanc cannelé, un liquide braise et noir qui tourne dedans, le nœud blanc au centre (référence choisie par Amdy le 19/12, refaite à nos couleurs). Trois états, jamais d'autre :
  * **Repos :** grise, immobile.
  * **Écoute :** le liquide tourne lentement, le contour ondule, la bulle gonfle avec la voix (`--niveau`, de 0 à 1), deux arcs fins en braise gravitent autour.
  * **Analyse :** le liquide et les arcs tournent plus vite.

  Les **vagues sonores** (`Ondes`, six barres rondes) l'accompagnent. Jamais d'orbe pour décorer : elle dit toujours un état réel. Pas de bleu, pas de lueur : seulement la braise, le sang de bœuf, le noir et le blanc.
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
* **Après le clic :** « Ce que PROME retient », derrière un onglet de la couleur du statut. La même phrase part dans la cloche.
* **La cloche (composant `Notifications`, barre haute) :** ce que PROME a appris ou retenu, au moment où ça arrive. Une nouveauté descend sous la barre quelques secondes (onglet vert : appris ou retenu ; onglet ambre : à tester), puis attend dans la liste. Exemple : « Une leçon a servi sur cet appel ». Les textes viennent du moteur.
* **Bouton Micro flottant :** toujours accessible sur chaque espace (rond encre, pictogramme micro en braise, label : *« Dis ce que tu veux faire »*). Un clic ouvre le micro : l'orbe suit la vraie voix, mesurée dans le navigateur. Rien n'est enregistré ni envoyé tant que le moteur n'est pas branché, et l'écran le dit.

---

## 5. Spécifications des 4 Écrans

### Cadre des écrans d'ordinateur (composant `Coquille`)
* **Rail de gauche, 72 px, en matière (`.bande`) :** l'emblème (retour à l'accueil), puis un pictogramme et son nom par espace prêt. L'espace courant est marqué. Un seul fond de survol glisse d'un espace à l'autre sous le pointeur (composant `SurvolFluide`).
* **Barre haute, fine :** le titre de l'écran en `.titre`, le rôle en étiquette, « Données simulées » toujours visible, et la cloche.
* Sur téléphone, le rail se couche et devient la bande du haut.

### Accueil
* **Thème :** Blanc. En haut, la matière sur toute la largeur avec le logo qui s'enroule.
* **Contenu :** la phrase du pitch en `.titre` (*« Chaque panne rend Brévane plus intelligente. Aujourd'hui, elle l'oublie. »*), et uniquement les espaces prêts, en lignes simples (pictogramme, nom, à quoi ça sert, format).

### A. Service client & Planning (Desktop, blanc)
* **Trois zones :**
  * **Gauche (étroite), « Appels en direct » :** l'appel en une ligne avec son orbe (onglet braise tant qu'il attend une décision, puis la couleur de la décision), ce que dit le client mot après mot (chaque mot arrive en braise, puis passe à l'encre), puis « À savoir » : les raisons de la gravité, en onglets.
  * **Centre (large) :** pendant l'appel, la grande orbe et l'état en `.titre` (« PROME écoute », puis « PROME choisit ») ; ensuite la décision.
  * **Droite :** « Comment PROME a réfléchi », qui s'écrit étape par étape pendant l'appel et reste à côté de la décision.
* **L'île :** pendant l'appel, une pastille noire au milieu de la barre haute dit ce que PROME fait (petite orbe, « PROME écoute », vagues sonores, durée). Elle disparaît quand la décision est prête.

### B. Technicien (Mobile, blanc)
* *Note : Si ouvert sur ordinateur, afficher dans un cadre de téléphone centré (`max-width: 430px`).*
* **Cibles tactiles :** Minimum `56px` de hauteur (usage avec gants).
* **Bande haute en matière (94 px) :** l'emblème, le numéro de machine, « Données simulées ».
* **Trois écrans, un seul gros bouton noir chacun, fixé en bas :**
  1. **Le verdict :** l'alerte en `.titre`, le nombre de fois en braise (*« Pompe de vidange changée 3 fois… »*), ce que PROME demande (onglet braise), la liste des **« Pièces probables »** (jamais « la bonne pièce »). Bouton : `Démarrer l'intervention`.
  2. **Le compte rendu :** un grand champ sans cadre, la caméra en lien. Bouton : `Valider et envoyer`.
  3. **L'envoi :** l'emblème qui s'enroule, la confirmation.

### C. Logistique & Direction (Desktop, blanc)
* **Bannière en matière** avec le filigrane, puis **trois chiffres** : chacun dit s'il est **Mesuré**, **Calculé** ou **Estimé**, et montre sa source au clic.
* **Focus unique :** une seule décision (ex. `9 931 €` de pièces dans 44 camions → `environ 300 retours évités`), avec son cheminement à côté (la mesure, les kits, la liste d'achat, les trois estimations, les limites).
* **« Ce que PROME a fait » (composant `Avancement`) :** sous la décision, lu en direct du moteur (`GET /api/apprentissage`), jamais en donnée d'exemple : les visites relues, les idées essayées seul, les règles passées à l'examen, la courbe d'apprentissage par trimestre (gris : sans les leçons ; vert : avec), et les règles gardées avec leur avant et leur après.
* **Indicateurs globaux :** masqués par défaut derrière *« Voir les chiffres »* (jamais en page d'accueil), avec ce que l'estimation ne prouve pas.

### D. Journal de nuit (Grand écran, Mode Sombre `#0B0B0C`)
* **Typographie :** 100 % `JetBrains Mono`.
* **Contenu :** Flux continu de vraies lignes horodatées, règles testées sur 2 ans avec badges `GARDÉE` (`#1E8E5A`), `REJETÉE` (`#C81E1E`) et `PAS ASSEZ DE CAS` (contour `#9BA3AA`). Cliquer sur une règle ouvre les cas testés.

---

## 6. Règles Éditoriales & Garde-fous (Strict)

1. **Aucun score de technicien :** Ne jamais afficher de note ou de pourcentage sur un technicien. Écrire plutôt : *« A l'habitude des machines à glaçons »*.
2. **Vocabulaire exact :** Toujours écrire **« Pièces probables »** (jamais « la bonne pièce »).
3. **Transparence financière :** Toujours distinguer visuellement les gains **Mesurés** des gains **Estimés**.
4. **Rien ne part sans humain :** Aucune action automatique sans clic explicite sur **Accepter**.
5. **Un écran, une idée, un bouton principal :** pas de carte dans une carte, pas de pastille décorative, pas trois boutons de même poids. Si un élément n'aide pas à décider, il passe derrière « Détail ».
6. **Le mouvement dit quelque chose :** l'emblème et l'orbe ne bougent que quand PROME travaille. Un bloc qui arrive monte de 12 px. Trois vitesses seulement : `--rapide` (90 ms, un survol), `--moyen` (180 ms, un bouton), `--lent` (280 ms, un panneau). Une sortie va plus vite qu'une entrée. Un appui se sent (le bouton s'enfonce, le téléphone vibre s'il le peut). Avec « mouvement réduit », tout se fige.