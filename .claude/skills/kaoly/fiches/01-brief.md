# Fiche 01 · Brief et données (09h30 à 10h30)

But : comprendre l'entreprise, ses données et la grille avant de chercher une idée.
Entrée : la transcription du lancement (Amdy l'enregistre au téléphone et la transcrit), le dataset (10h00), `HACKATHON.md` pré-rempli.
Sortie : `HACKATHON.md` partie « Brief du jour » remplie, `docs/DONNEES.md` écrit, carte des process, annonce dans le Tableau.

## Étape 0 · Pendant le lancement (09h30 à 10h00)

- Amdy enregistre tout le discours (dictaphone du téléphone), puis le transcrit.
- Oscar note à la main ce que la notation précise à l'oral et ce que le CEO de l'entreprise dit de ses douleurs.
- À la fin, l'un de nous pose à l'organisation les 5 questions de `HACKATHON.md`, partie « Données ». Réponses notées.

## Étape 1 · Décoder (10 min)

Remplis ce tableau depuis la transcription. Une ligne par case. Écris « inconnu » plutôt que deviner.

| Case | Contenu |
|---|---|
| Problème vécu | Qui souffre, de quoi, à quelle fréquence |
| Utilisateurs | Qui utilise, qui paie, qui décide (le patron de PME) |
| Contraintes | Données fournies, outils de l'entreprise, règles |
| Déjà essayé | Ce que l'entreprise fait aujourd'hui, et pourquoi ça ne suffit pas |
| Livrables | URL en ligne, dépôt public, lien de démo, schéma, sur BuilderBase avant 17h00 |
| Non-dit | Ce que Kaoly espère sans le dire : un outil qu'ils pourraient installer chez leurs clients |

## Étape 2 · Carte des données (sous-agent, dès 10h00, 20 min au plus)

Lance un sous-agent sur le dataset. Il écrit `docs/DONNEES.md` depuis le modèle `.claude/skills/kaoly-lancement/modeles/DONNEES.md` :
1. Chaque fichier : format, lignes, champs, période couverte, qualité (vides, doublons, incohérences).
2. Les process visibles dans les données : qui fait quoi, à quelle fréquence, avec quels documents.
3. Les chiffres clés avec leur source exacte (fichier, colonne, filtre). Rien d'estimé sans le mot « hypothèse ».
4. Les exceptions et les cas difficiles : ils feront le « cas difficile » de la démo.
5. Ce qui manque pour chiffrer un gain en heures et en euros.

## Étape 3 · Carte des process, façon Kaoly (10 min)

C'est le livrable de Kaoly chez ses clients. Le faire nous-mêmes montre qu'on a compris leur métier.

| Process | Qui | Volume par mois (source) | Minutes par unité (source ou hypothèse) | Heures par mois | Exceptions | Données dispo |
|---|---|---|---|---|---|---|

Classe les process par heures par mois. Les 3 premiers sont les candidats de la fiche 02.

## Étape 4 · Question décisionnelle (5 min)

Écris une phrase : « Comment [entreprise] peut-elle [résultat mesurable] pour [utilisateurs], dès lundi, sans changer ses outils ? »
Ajoute dessous : « La plupart des équipes proposeront : ... ». C'est la piste à dépasser.

## Étape 5 · Question au jury (une personne, 10 min, en parallèle)

Pendant que les agents lisent les données, l'un de nous va voir le CEO de l'entreprise, puis un fondateur de Kaoly.
Questions, une à la fois :
1. « Si vous ne pouviez installer qu'un seul outil lundi, qu'est-ce qu'il ferait ? »
2. « Qu'est-ce qui vous ferait dire : ça, je le veux ? »
3. « Où perdez-vous le plus de temps chaque semaine ? »
Note les réponses mot pour mot dans `HACKATHON.md`, partie « Jury ». Leurs mots deviennent souvent le wow et la phrase du pitch.

## Étape 6 · Vague 1 de recherche (sous-agent, en parallèle, 20 min au plus)

Rapport de 3 à 5 points, chacun avec sa source :
1. Le secteur de l'entreprise : chaîne de valeur, où la valeur se perd, ce qui rend le problème urgent maintenant.
2. Ce que tout le monde fera : les 3 idées évidentes, avec P (part des équipes qui y penseront, de 0 à 1).
3. Angles morts : au moins 2 par catégorie (données, outils, utilisateurs, usages). Pour chacun : P, gain, légalité.
4. Portrait du jury en 5 lignes, depuis `HACKATHON.md` : qui, métier, ce qu'il attend, ce qui l'agace, une question qu'il posera.

Pas de source : écris « non vérifié ». N'invente rien.

## Sortie

1. Remplis `HACKATHON.md` (Brief du jour, Décodage, Question décisionnelle, Jury, Vague 1) et `docs/DONNEES.md`.
2. Ouvre la PR avec `kaoly-push`. Annonce-la dans le Tableau.
3. Passe à la fiche 02, à 10h30 au plus tard.
