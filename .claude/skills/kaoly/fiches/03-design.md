# Fiche 03 · Design (10h50 à 11h10, zone Interface)

But : un style net, fixé en 20 min, que tous les agents suivent sans dériver.
Entrée : `PROJET.md`, la grille. Sortie : `DESIGN.md` validé. La page `/design` devient la tâche A01.

## Étape 1 · Choisir une direction (3 min)

Trois directions préparées la veille. Contrastes vérifiés : texte 15:1 ou plus, boutons 5:1 ou plus, bordures 3:1 ou plus.

| Direction | Ambiance | Couleurs | Quand la prendre |
|---|---|---|---|
| A · Atelier | Chaleureuse, sobre, éditoriale. Proche de l'univers visuel de Kaoly | Fond crème `#FBFAF6`, texte encre `#1F1E1B`, action orange brûlé `#A8491A` | Par défaut : le produit a l'air installable par Kaoly |
| B · Registre | Nette, administrative, rassurante | Fond `#FAFAF9`, texte `#1C2024`, action vert profond `#1F6F5C` | Cas finance, compta, administratif |
| C · Terrain | Contraste fort, grosses cibles, lisible dehors | Fond blanc, texte `#111418`, action orange chantier `#C2410C` | Capture terrain sur téléphone |

Police : Geist et Geist Mono (déjà dans le squelette Next.js, zéro réglage).
Le produit garde son propre nom. Jamais le logo ni le nom de Kaoly comme marque.
Amdy choisit. L'agent ne choisit pas.

## Étape 2 · DESIGN.md (10 min)

Remplis `DESIGN.md` depuis le modèle `.claude/skills/kaoly-lancement/modeles/DESIGN.md`. Il contient déjà la direction A. Pour B ou C, remplace les couleurs par celles du tableau, et garde le reste.
Valeurs de B : surface `#FAFAF9`, on-surface `#1C2024`, muted `#59616B`, outline `#8A9199`, primary `#1F6F5C`, primary-hover `#195C4C`, on-primary `#FFFFFF`, danger `#B42318`.
Valeurs de C : surface `#FFFFFF`, on-surface `#111418`, muted `#4B5563`, outline `#6B7280`, primary `#C2410C`, primary-hover `#9A3412`, on-primary `#FFFFFF`, danger `#B91C1C`.
Chaque couleur a une fonction : action, alerte, fond, texte.

## Étape 3 · Page de référence (tâche A01, 20 min)

- Une page `/design` : boutons, champs, cartes, titres, états vide, chargement et erreur, bandeau « données simulées ».
- Composants shadcn/ui, réglés par les tokens de `DESIGN.md`.
- Vérifiée à 1280 px et à 375 px.

## Étape 4 · Contrôle (5 min)

1. Yeux plissés : on voit d'abord l'action principale, puis le reste.
2. Un sous-agent à contexte séparé passe la page et rend les défauts classés par gravité.

## À rejeter

- Petites capitales au-dessus des titres. Cartes toutes identiques. Dégradés décoratifs.
- Emoji dans l'interface. Tiret cadratin. Flèche « → » dans les textes.
- Police Inter. Plus de 2 polices, sauf une police de code. Noir pur.
- Texte de moins de 16 px dans les champs.

## Règles

- Changer `DESIGN.md` après sa validation : c'est la zone Interface. L'autre envoie un prompt de zone.
- Les slides de la finale et la vidéo suivent les mêmes couleurs et les mêmes polices que l'app.
