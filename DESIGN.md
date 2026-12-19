# PROME : Design System & Directives UI/UX

> **Usage :** Ce document sert de référence unique pour générer les interfaces de **PROME** (Brévane).
> **Principe absolu :** PROME n'est **jamais** une interface de chat. Chaque écran affiche **une décision à la fois** en 5 blocs structurés, suivie de 3 actions humaines.

---

## 1. Identité & Direction Artistique

* **Nom :** PROME (pour Brévane)
* **Positionnement visuel :** Industriel, précis, sobre et ultra-lisible. Fait le pont entre le terrain (gants, lumière forte, un seul gros bouton) et le bureau (preuves chiffrées, décisions rapides).
* **Matière signature (Verre cannelé + grain photo) :**
  * À utiliser **uniquement** sur l'écran d'accueil (Hero), les bannières de rôle et l'état « PROME analyse en direct » (appel en cours / boucle de nuit).
  * **Zéro bruit dans la lecture :** L'intérieur des cartes de décision utilise des surfaces mates et nettes pour une lisibilité à 100 % sur scène comme sur smartphone.

---

## 2. Tokens de Couleurs (CSS / Tailwind)

```css
:root {
  /* Fonds & Surfaces : Mode Sombre (Terrain, Caméra, Journal de nuit, Scène) */
  --bg-obsidian: #0B0B0C;
  --surface-charcoal: #16171A;
  --border-dark: rgba(155, 163, 170, 0.22);

  /* Fonds & Surfaces : Mode Clair (Bureau : Service client, Planning, Direction) */
  --bg-offwhite: #F5F2EB;
  --surface-white: #FFFFFF;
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

* **Titres & Décisions :** `Inter` ou `Space Grotesk`, Bold (700), `24px` à `32px`, letter-spacing `-0.02em`.
* **Corps & Lecture :** `Inter`, Regular (400) / Medium (500), `15px` à `16px`, line-height `1.5`.
* **Données, Références & Logs :** `JetBrains Mono`, Medium (500), `12px` à `14px` (ex. `EQ-242112`, `POMPE-FRI-100`, horodatages du journal de nuit).
* **Règle numérique obligatoire :** Appliquer `font-variant-numeric: tabular-nums;` sur tous les chiffres, prix (`9 931 €`), pourcentages (`71 %`) et compteurs.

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
* **Conteneur :** Bordure `1px solid`, rayon `12px`, padding `20px` (mobile) / `24px` (desktop).
* **En-tête :** Badge d'espace + badge statut + horodatage en `JetBrains Mono`.
* **Les 5 blocs empilés (ordre fixe) :**
  1. **Contexte :** Puces cliquables vers les documents sources (`EQ-242112`, `Crêpes & Co`, `Sans contrat`).
  2. **Détection :** 1 phrase courte mise en avant, bordure gauche `3px solid #E84524` si panne répétée critique.
  3. **Preuve :** Liste compacte chiffrée (`9 pannes · 13 déplacements · 3 pompes en 6 mois`).
  4. **Recommandation :** Action concrète + impact en gros chiffres + pastille **Mesuré** (fond plein `#1E8E5A`) ou **Estimé** (contour `#9BA3AA`).
  5. **Suivi :** Critère de vérification à date.
* **Barre d'actions fixe (Human-in-the-loop) :**
  * **Accepter** : Bouton principal plein (`#1E8E5A` ou `#111214`).
  * **Modifier** : Bouton secondaire contour (`#111214` / `#F5F2EB`).
  * **Refuser** : Bouton texte/contour rouge (`#C81E1E`). **Comportement obligatoire :** ouvre un champ rapide « Pourquoi ? » pour que PROME apprenne du refus.
* **Bouton Micro flottant :** Toujours accessible sur chaque espace (`#E84524`, label : *« Dis ce que tu veux faire »*).

---

## 5. Spécifications des 4 Écrans

### Accueil
* **Thème :** Sombre (`#0B0B0C`) avec fond verre cannelé + grain.
* **Contenu :** Logo PROME, la phrase du pitch (*« Chaque panne rend Brévane plus intelligente. Aujourd'hui, elle l'oublie. »*), et uniquement les espaces prêts à l'écran.

### A. Service client & Planning (Desktop, Mode Clair `#F5F2EB`)
* **Grille 2 colonnes :**
  * **Gauche (40 %) :** Flux d'appel en direct (transcript qui défile) + barre des **Sources qui s'allument** (Appels, Historique machine, Stock camion, Contrats). Chaque source passe de `opacity: 0.25` à un halo `#E84524` pulsé lorsqu'elle est lue.
  * **Droite (60 %) :** La Carte de Décision complète (fiche client, machine, technicien recommandé, 3 boutons).

### B. Technicien (Mobile, Mode Sombre `#0B0B0C`)
* *Note : Si ouvert sur ordinateur, afficher dans un cadre de téléphone centré (`max-width: 430px`).*
* **Cibles tactiles :** Minimum `56px` de hauteur (usage avec gants).
* **Structure :**
  * Vue caméra plein cadre en haut avec bandeau d'alerte `#E84524` (*« Cherche la cause : pompe changée 3 fois en 6 mois »*).
  * Liste des **« Pièces probables »** (jamais « la bonne pièce »).
  * Rapport pré-rempli par la caméra/voix.
  * **Un seul gros bouton pleine largeur** fixé en bas d'écran (`Valider et envoyer`).

### C. Logistique & Direction (Desktop, Mode Clair `#F5F2EB`)
* **Focus unique :** Une seule grande Carte de Décision centrée (ex. `9 931 €` de pièces dans 44 camions → `environ 300 retours évités`).
* **Indicateurs globaux :** Masqués par défaut derrière un bouton secondaire *« Voir les chiffres »* (jamais en page d'accueil).

### D. Journal de nuit (Grand écran, Mode Sombre `#0B0B0C`)
* **Typographie :** 100 % `JetBrains Mono`.
* **Contenu :** Flux continu de vraies lignes horodatées, règles testées sur 2 ans avec badges `GARDÉE` (`#1E8E5A`), `REJETÉE` (`#C81E1E`) et `PAS ASSEZ DE CAS` (contour `#9BA3AA`). Cliquer sur une règle ouvre les cas testés.

---

## 6. Règles Éditoriales & Garde-fous (Strict)

1. **Aucun score de technicien :** Ne jamais afficher de note ou de pourcentage sur un technicien. Écrire plutôt : *« A l'habitude des machines à glaçons »*.
2. **Vocabulaire exact :** Toujours écrire **« Pièces probables »** (jamais « la bonne pièce »).
3. **Transparence financière :** Toujours distinguer visuellement les gains **Mesurés** des gains **Estimés**.
4. **Rien ne part sans humain :** Aucune action automatique sans clic explicite sur **Accepter**.