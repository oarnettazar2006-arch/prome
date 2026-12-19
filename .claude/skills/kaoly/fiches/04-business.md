# Fiche 04 · Valeur business (30 points sur 100)

But : un chiffrage court, mesuré sur le dataset quand c'est possible, sourcé, et visible dans l'app. Durée : 30 min au plus.
Entrée : `HACKATHON.md`, `docs/DONNEES.md`, la carte des process (fiche 01), les réponses du jury.
Sortie : section « Business » de `PROJET.md`, un écran ou un bloc « Impact » dans l'app, une ligne du README.

La grille dit : impact mesurable sur les opérations réelles, ou outil que Kaoly et des patrons de PME pourraient déployer lundi. On vise les deux.

## Étape 1 · Mesurer ce qu'on peut mesurer

Préfère toujours une mesure à une estimation. Pendant les exécutions sur le dataset, l'app enregistre :
- le nombre de cas traités ;
- la part traitée sans humain, et la part envoyée en approbation ;
- le temps de traitement par cas ;
- le coût réel en jetons par cas (lu dans la réponse de l'API du modèle).

Ces chiffres sont réels. Ils vont dans l'écran « Impact » et dans le README.

## Étape 2 · Valeur, façon Kaoly : des heures et des euros

Valeur par mois = volume par mois × minutes gagnées par cas × part automatisée × coût horaire chargé ÷ 60.
- Volume : `docs/DONNEES.md`, avec sa source.
- Minutes gagnées par cas : dites par le CEO de l'entreprise, sinon « hypothèse » affichée.
- Part automatisée : mesurée à l'étape 1.
- Coût horaire chargé : une source publique, sinon « hypothèse » affichée.

## Étape 3 · Coûts

Coût par mois = coût par cas mesuré × volume par mois, plus l'hébergement. Le forfait de Kaoly n'est pas public : ne l'invente pas.

## Étape 4 · Résultat

- Gain net par mois = valeur moins coûts. Rapport valeur sur coût.
- Trois scénarios : prudent, central, optimiste. On présente le central. On montre le prudent.
- Si l'idée crée un revenu : euros par mois récupérés ou générés, mêmes règles de source.

## Étape 5 · « Déployable lundi »

Trois lignes, à mettre dans le README et le pitch :
1. Ce qu'on branche chez l'entreprise, en lecture seule.
2. Le seuil au-dessus duquel un humain valide, et qui valide.
3. Ce que Kaoly réutilise chez une autre PME (le composant), et ce qui est propre à cette entreprise (la configuration).

## Étape 6 · Contrôles de cohérence

- Le gain par employé reste crédible face à son temps de travail.
- Les unités sont les mêmes partout (par mois, en euros).
- Un juré peut refaire le calcul en 30 secondes.

## Règles

- Pas de chiffre sans source ou sans le mot « hypothèse ».
- Le chiffre mesuré passe avant le chiffre estimé, à l'écran comme au pitch.
- Ton respectueux envers l'entreprise et ses outils (`lecons.md`).
