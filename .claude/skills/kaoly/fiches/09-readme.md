# Fiche 09 · README, schémas et soumission

But : à 17h10, un juré qui n'a jamais vu notre table comprend le projet, ouvre l'app, voit la preuve et lit le schéma, depuis la page d'accueil du dépôt.
C'est le premier filtre vers la finale. Propriétaire : zone Récit (`README.md`). Les schémas viennent de `docs/ARCHITECTURE.md` (zone Moteur).

## Calendrier

- 11h10 (étape 3 du lancement) : squelette du README depuis `.claude/skills/kaoly-lancement/modeles/README.md`, avec l'URL en ligne et les deux schémas v1.
- 15h30 à 16h20 : README complet, captures, chiffres mesurés.
- 16h20 : vidéo liée en haut (fiche 05, étape 5).
- 16h45 : soumission BuilderBase. Pas 16h59.

## Étape 1 · Ordre du README (en anglais, une page et demie au plus)

1. Nom et phrase du projet (15 mots au plus).
2. **Live demo** (URL de production) et **Video** (60 à 120 s), sur les deux premières lignes.
3. Le problème de l'entreprise, pour qui, combien il coûte : 3 phrases, avec un chiffre du dataset.
4. Ce que fait le produit, le wow, et comment l'essayer en 3 clics sur le dataset de l'événement.
5. Résultats mesurés : tableau métrique, valeur, comment c'est mesuré.
6. Schéma 1 · workflow IA du produit (Mermaid) : données, modèles ou agents, approbation, actions, journal.
7. Schéma 2 · comment on l'a construit (Mermaid) : étude des données, choix de l'idée, sessions d'agents, PR, CI, mise en ligne.
8. Architecture et carte du code : dossiers principaux, renvoi à `docs/CODE.md`, stack.
9. Sécurité : 4 à 6 lignes (fiche 10).
10. Réel ou simulé : le tableau de `PROJET.md`, recopié tel quel.
11. « Deployable on Monday » : les 3 lignes de la fiche 04, étape 5.
12. Équipe et usage de l'IA (Claude Code), dit clairement.

## Étape 2 · Schémas

- Mermaid dans un bloc ```mermaid du README : GitHub le dessine tout seul.
- Libellés entre guillemets (`A["Agent"]`), 12 boîtes au plus par schéma, de gauche à droite.
- Le schéma montre ce que fait le vrai code, pas une intention. Pas de copie de prompt.
- Vérifie le rendu sur la page GitHub de la PR (onglet du fichier) avant la fusion.

## Étape 3 · Contrôles avant la soumission

- [ ] Le lien Live demo ouvre l'app en navigation privée, sans compte.
- [ ] Le lien Video marche en navigation privée.
- [ ] Les deux schémas s'affichent sur GitHub.
- [ ] Chaque chiffre a sa source. Rien d'inventé.
- [ ] Aucun secret, même partiel, dans le dépôt (la CI le vérifie).
- [ ] `node scripts/prod.mjs` affiche OK.

## Étape 4 · Soumission BuilderBase (16h45)

Champs attendus : URL en ligne, dépôt public, lien de démo (la vidéo), schéma du workflow (lien vers le README ou une image).
Après l'envoi : capture d'écran de la confirmation, postée dans le Tableau.

## Règles

- Ouvre la PR avec `kaoly-push`.
- Après 17h00 : plus aucune fusion. Le README est gelé avec le code.
