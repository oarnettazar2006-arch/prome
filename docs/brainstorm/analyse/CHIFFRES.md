# Brévane : chiffres tirés des données (19/12, 11 h 30, sans les doublons)

> Recherche du matin, certains chiffres ont été corrigés depuis : voir `PROJET.md`.

Période : 01/12/2024 au 30/11/2026. Année 1 = jusqu'au 30/11/2025, année 2 = ensuite.
Les 326 visites en double de `interventions_idf.csv` sont retirées au chargement.

Pour relancer, depuis la racine du dépôt :

```sh
mkdir -p .kaoly-tmp/analyse
cd .kaoly-tmp/analyse
python3 ../../docs/brainstorm/analyse/charge.py b.db
python3 ../../docs/brainstorm/analyse/kit.py
```

| Sujet | Ce que les gens disent | Ce que disent les données | Script |
|---|---|---|---|
| Panne réglée au 1er passage | 80 % (opérations), 9 sur 10 (planificateur) | 69 % à Paris, 68 % à Lyon | rev, rate |
| Revisites à Lyon | « deux fois moins qu'à Paris » | même taux | rate |
| Visites sans la bonne pièce | « des pièces spéciales » | 8 432 en deux ans, dont 4 016 en année 2 | predit |
| Origine des pièces posées au retour | | 55 % étaient au magasin, le reste commandé | predit |
| Retours en année 2 | | 5 600, 104 min chacun à Paris (trajet + sur place). Lyon : durée supposée égale | predit |
| Prestations jamais facturées, plus de 6 semaines | « on facture tout » | 2 020, environ 418 k€ HT, perdus selon la règle interne | fact |
| Prestations pas encore facturées, moins de 6 semaines | | 331, environ 68 k€ HT, à facturer maintenant | fact |
| Clients sous contrat facturés à tort (Lyon) | « parfois » | 629 factures, environ 94 k€ HT | fact |
| Factures échues impayées | | 1,94 M€ TTC, dont 804 k€ jamais relancés (978 factures) | enc |
| Contrats arrivés à échéance et perdus | | 223, 306 k€ par an. 138 sans aucune proposition envoyée : 188 k€ par an | enc, suite |
| Contrats à renouveler sous 90 jours | | 80, dont 37 sans proposition : 45 k€ par an | suite |
| Devis | « 48 heures » | 8 jours en moyenne. 42 % acceptés si envoyé sous 2 jours, 24 % après 20 jours | enc |
| Garanties fabricants | « on en rate la moitié » | 219 cas éligibles, 65 réclamés. Petit sujet : 51 k€ en deux ans | gar |
| Contenu des camions (Île-de-France) | « Le kit date de 2019 » | La pièce était vraiment à bord dans 25 % des cas en année 2 (1 027 sur 4 076). Le kit prévu en couvrirait 30 %. Les deux tiers des lignes n'ont jamais servi à leur technicien | kit, liste10k |
| Compléter les camions pour moins de 10 k€ | | 9 931 €, 484 pièces, 15 références. Environ 300 retours évités en année 2 (398 sans aucune rupture, 287 à 337 avec), liste choisie sur l'année 1 | budget, liste10k |
| Renvoyer le technicien qui connaît la machine | | Aucune différence : 69 % contre 69 % | quitech |
| Envoyer celui qui réussit le mieux sur ce type | | Aucune différence à type d'appareil égal : 69,4 % contre 68,6 %. L'écart de 72 contre 65 venait du mélange des types faciles et difficiles | quitech |
| Niveau du technicien | | Senior 72 %, confirmé 69 %, junior 63 %. Senior devant junior sur 11 types d'appareil sur 12 | quitech |
| Effet domino entre machines d'un même client | | Absent : 24,6 % contre 24,1 % | cascade |
| Suite de pièces sur une même machine | | Absente à type de machine égal | chaine |
| Machines fragiles | | 58 % retombent en panne après trois pannes, 37 % sans panne | fragile |
| Même pièce reposée sur la même machine en moins d'un an | | 283 fois, 262 machines, technicien différent 96 % du temps | recur |
| Pièce manquante présente ailleurs | | Dans un autre camion de Paris : 33 %. Sinon au magasin : 29 %. Inventaire de novembre 2026 | camions |
| Visites pour une porte mal fermée ou une surcharge, 12 mois | | 371 sous contrat (127 min chacune), 1 068 hors contrat (227 € facturés en moyenne) | triage |
| Durée d'un retour | « 1 h 30 » | 104 min mesurées, trajet compris (4 201 retours en 12 mois) | triage |

**Test PROME** (predit.py) : appris sur l'année 1, testé sur les 4 016 visites de l'année 2 où la pièce manquait, avec seulement le symptôme du client, le type et la marque de l'appareil. Bonne référence en 1er choix : 34 %. Dans les 3 premières : 59 %. Dans les 5 premières : 68 %.

Réserves : facturation Lyon calculée après rapprochement de 1 719 factures sans référence par client et date. 140 dates de mise en service illisibles ignorées (garanties). Formule du contrat à Lyon déduite du client quand l'appareil est en texte libre.
