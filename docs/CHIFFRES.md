# Les chiffres de Prome

Pour le devis, le README, la vidéo et le pitch. Ces montants font foi. Vérifiés le 19.12.2026.
Tous les prix sont hors taxes. « Estimé » veut dire calculé sur le passé, pas encore vécu.

## 1. Le devis

### Les parties

| | |
|---|---|
| Client | Brévane Froid & Cuisine SAS, Gennevilliers (entreprise fictive de l'événement) |
| Prestataire | Prome, par Oscar Arnett-Azar et Amdy Bouviala |
| Slogan | « No going back. » En français : « On n'y revient pas. » |
| Mention à garder | « Devis de démonstration, Kaoly Hackathon, 19.12.2026 » |

Prome n'est pas une société : on n'invente ni SIRET, ni numéro de TVA, ni adresse.

### Les lignes du devis

Le devis d'une page est prêt : `docs/devis-prome-en.pdf`.

| En anglais | En français | Quantité | Prix unitaire | Total HT | TVA 20 % | Total TTC |
|---|---|---|---|---|---|---|
| Four-week trial, 10 vans, set-up included | Essai de 4 semaines, 10 camions, installation comprise | 1 | 1 000 € | **1 000 €** | 200 € | 1 200 € |
| Then: Prome, per van and per month | Ensuite : Prome, par camion et par mois | 44 | 20 € | **880 € par mois** | 176 € | 1 056 € |
| The same, over one year | La même chose, sur un an | 44 x 12 | 20 € | **10 560 € par an** | 2 112 € | 12 672 € |

### Les pièces à mettre dans les camions

Brévane les achète à ses fournisseurs et les garde dans son stock. Prome ne les vend pas et ne prend rien dessus.

| Camion | Nombre à Paris | Pièces par camion | Prix d'achat par camion | Total |
|---|---|---|---|---|
| Frigoriste | 32 | 11 | 229,58 € | 7 346,56 € |
| Cuisine professionnelle | 12 | 11 | 215,37 € | 2 584,44 € |
| **Total** | **44** | 484 pièces, 15 références | | **9 931 €** |

Pour l'essai, avec 7 camions de frigoriste et 3 de cuisine : 2 253,17 € de pièces. La liste complète, avec les références : `GET /api/decisions/direction`.

La première année, pour les 44 camions : 1 000 € d'essai, 10 560 € de Prome et 9 931 € de pièces, soit **21 491 €**.
Les pièces utilisées se rachètent ensuite : environ 10 662 € dans l'année, estimé.

### Ce qui est compris

- L'écoute de l'appel, la fiche et la gravité proposée.
- Trois pièces probables, l'endroit où elles sont, et trois techniciens au choix.
- Le brief du technicien et son compte rendu dicté.
- Le journal de ce que Prome a appris, et l'écran de la direction.

### Ce qui n'est pas compris

- Les pièces.
- Le branchement sur les outils en direct (Teams, Outlook, planning) : prévu, à chiffrer à part.
- L'agence de Lyon : nos gains sont mesurés à Paris seulement.

### Les engagements

- Prome lit les fichiers et n'écrit rien dedans.
- Prome propose, une personne décide.
- Aucun technicien n'est noté.
- L'essai s'arrête au bout de 4 semaines, sans suite automatique. Ensuite, Brévane peut arrêter à la fin de n'importe quel mois.
- L'installation est comprise dans le prix de l'essai. Aucun prix par appel ni par utilisateur.

### Ce qu'on mesure pendant l'essai

Dix camions pendant quatre semaines, cela fait environ 215 dépannages et 73 retours.
On attend environ 5 retours évités : **c'est trop peu pour prouver une baisse**. On le dit nous-mêmes. On juge donc sur ceci, comme dans `docs/CONTRAT.md` :

1. Les pièces demandées étaient-elles à bord ? 25 fois sur 100 aujourd'hui, environ 34 attendues. Sur 70 demandes, c'est une première indication, pas une preuve.
2. La pièce posée était-elle dans les trois propositions ? Repère : 71 fois sur 100 sur les pannes passées.
3. Combien de propositions le planning accepte, corrige ou refuse ?
4. Les retours, comptés ensemble, sans conclure dessus.

### À décider à deux avant d'imprimer

- Qui fournit l'ordinateur qui fait tourner l'IA après l'essai.
- La durée de validité du devis et le délai de paiement.

## 2. Pourquoi 20 € par camion

| Argument | Chiffre | Calcul |
|---|---|---|
| Visites de plus à faire pour payer Prome | **62 par an**, estimé | 10 560 € / 171 € |
| La première année, avec l'essai et les pièces | 126, estimé | 21 491 € / 171 € |
| Créneaux libérés | environ 300 par an, estimé | les retours évités |
| Salaires de ces heures aujourd'hui | environ 13 800 € par an, estimé | 520 h x 26,5 €, bas des tranches de `rh/salaries.csv` |
| Si tous les créneaux sont remplis | jusqu'à 51 300 € par an, estimé | 300 x 171 € |

171 € est la visite la moins chère à Paris : 79 € de déplacement et une heure à 92 € (`documents/grille_tarifaire_2026.md`).

L'achat de pièces, 9 931 €, reste sous la limite de 10 000 € au-delà de laquelle l'administratrice judiciaire doit donner son accord. Cette limite ne concerne que l'achat de pièces : on ne dit pas que le prix de Prome passe dessous.

## 3. Ce que Prome change

| Mesure | Valeur | Source |
|---|---|---|
| Retours évités, Paris | environ 300 par an, estimé | `GET /api/decisions/direction` : 398 au mieux, 337 avec les ruptures de stock, 300 annoncés |
| Durée d'un retour | 104 minutes, route comprise | 4 201 retours terminés à Paris en 12 mois |
| Temps rendu | environ 520 heures par an, estimé | 300 x 104 minutes |
| Pièce posée dans les trois propositions | 57 fois sur 100, puis **71** avec la leçon apprise | Apprise sur l'année 1, vérifiée sur 3 865 pannes de l'année 2 |
| De la fin de l'appel à la fiche | environ 3 secondes avec l'IA du Mac | 3 vrais appels sur 3 |
| Coût de l'IA par appel | 0 € | Les modèles tournent sur le Mac |

## 4. Le problème : 806 596 € par an

Du 01.12.2025 au 30.11.2026, Paris et Lyon, aux tarifs de Brévane. Réponse complète : `GET /api/pertes`.

| Fuite | Nombre | Montant |
|---|---|---|
| Déplacements de retour, jamais facturés | 5 560 retours | 425 650 € |
| Main-d'œuvre offerte sur les retours sous contrat | 1 448 retours | 165 778 € |
| Contrats échus, jamais renouvelés, montant net | 223 contrats | 118 858 € |
| Travail fait, jamais facturé | 472 visites | 96 310 € |
| **Total** | | **806 596 €** |

- **591 428 €, soit 73 %, ont une seule cause : revenir chez le client.**
- Contrôle : la même règle retrouve 97,5 % de 35 002 vraies factures au montant exact.
- À faire lundi : facturer 293 visites encore facturables (61 211 €). Reproposer un contrat aux 191 clients échus qui appellent encore. Renouveler 80 contrats qui finissent sous 90 jours (105 970 € par an).

## 5. À dire, à ne pas dire

| À ne pas dire | À dire |
|---|---|
| « Prome fait gagner 800 000 € » | « Plus de 800 000 € s'échappent chaque année. Les trois quarts viennent des retours. » |
| « On a trouvé leur million » | « La direction cherche 1 M€ de résultat. Nos 806 596 € sont une valeur à leurs tarifs. » |
| « 300 retours évités » | « Environ 300 par an, estimé sur le passé » |
| « La bonne pièce » | « Les pièces probables » |
| « La pompe changée trois fois est la même » | « La pompe de vidange a été changée trois fois » |
| « L'essai prouvera la baisse des retours » | « L'essai montre si les propositions sont bonnes » |
