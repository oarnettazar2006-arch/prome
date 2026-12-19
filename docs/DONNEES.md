# docs/DONNEES.md · carte du dataset de l'événement

Tenu par la zone Moteur. Chiffres mesurés le 19.12.2026 sur `data/`. Dictionnaire complet des colonnes : `data/SCHEMA.json`.

## Où sont les données
- Chemin local : `data/`, identique à l'octet près au dépôt officiel. Ne modifie jamais ces fichiers.
- Autorisation pour le dépôt public : oui. Le dépôt officiel demande de le cloner ou de le forker, données comprises.
- Période : du 01.12.2024 au 30.11.2026, plus un planning du 01 au 05.12.2026.

## Fichiers
| Fichier | Lignes | Contenu | À savoir |
|---|---|---|---|
| `interventions/interventions_idf.csv` | 41 277 | Visites de Paris | **326 lignes en double** : 40 951 visites uniques |
| `interventions/interventions_lyon.csv` | 12 942 | Visites de Lyon | Bons papier recopiés. Séparateur `;` |
| `interventions/interventions_planifiees.csv` | 190 | Semaine du 01 au 05.12.2026 | Deux sites |
| `interventions/pieces_utilisees.csv` | 9 128 | Pièces saisies par visite | Lyon saisit peu : lire aussi `Observations` |
| `parc/parc_equipements.csv` | 28 580 | Machines chez les clients | Charge de gaz vide : 38 % à Lyon, 6 % à Paris (machines avec fluide) |
| `telephonie/appels_aircall.csv` | 93 113 | Journal des appels | Aucun enregistrement audio |
| `messagerie/courriels.jsonl` | 37 462 | 7 boîtes partagées | Pièces jointes : noms de fichiers seulement |
| `messagerie/teams.jsonl` | 10 830 | Messages internes | |
| `crm/clients_idf_sellsy.csv` | 4 152 | Clients de Paris | 106 fiches partagent leur SIRET avec une autre |
| `crm/clients_lyon_ebp.csv` | 1 229 | Clients de Lyon | 37 SIRET sont aussi à Paris. Séparateur `;` |
| `contrats/contrats_maintenance.csv` | 1 675 | Contrats | Le contrat actif se lit dans `statut` |
| `commerce/devis.csv` | 4 864 | Devis | |
| `finance/factures_idf_sage.csv` | 31 663 | Factures de Paris | |
| `finance/factures_lyon_ebp.csv` | 9 661 | Factures de Lyon | Le numéro de bon manque parfois. Séparateur `;` |
| `stock/catalogue_pieces.csv` | 571 | Pièces et prix | |
| `stock/stock_magasins.csv` | 571 | Stock des deux magasins | Ne dit pas si une pièce est réservée |
| `stock/stock_vehicules.csv` | 2 480 | Stock de chaque camion | Inventaire de novembre 2026 |
| `stock/garanties_constructeur.csv` | 84 | Demandes de garantie | |
| `rh/salaries.csv` | 160 | Salariés | Les partis ont une `date_sortie` |
| `rh/planning_techniciens.csv` | 30 817 | Présence par jour | |

## Pièges de lecture
1. Retire les doublons de `interventions_idf.csv` avant tout calcul.
2. Lyon : séparateur `;`, encodage `utf-8-sig`, virgule décimale, dates en `jj/mm/aa` ou `jj/mm/aaaa`.
3. Lyon : 45 % des bons de dépannage et de retour n'ont pas d'identifiant de machine, seulement un texte (« la machine à glaçons salle »).
4. Initiales : 6 paires de techniciens actifs ont les mêmes. Vérifie le site et le métier.
5. Une même machine ou un même client peut exister sous deux fiches.
6. Dans un texte, une pièce s'écrit `FAMILLE-MARQUE-NUMÉRO`, par exemple `VEVAP-KAL-100`.
7. Paris : 1 082 visites sur une machine sous contrat n'ont pas leur `contrat_id`. Lis celui de la machine dans le parc. Le contrat peut être au nom d'une autre fiche du même client.
8. Quelques durées de visite sont négatives : les factures comptent la durée sans le signe.
9. Lyon : 1 721 factures de visite n'ont pas de numéro de bon. Rapproche-les par client, montant et date.

## Volumes par mois (total sur 24 mois, divisé par 24)
| Flux | Par mois | Source |
|---|---|---|
| Appels | 3 880 | `appels_aircall.csv` |
| Visites | 2 246 | les deux fichiers de visites, sans doublons |
| Factures | 1 722 | les deux fichiers de factures |
| Courriels | 1 561 | `courriels.jsonl` |
| Devis | 203 | `devis.csv` |

## Données personnelles
Noms, téléphones et courriels sont fictifs. N'affiche ni téléphone ni courriel dans la démo. Ne contacte jamais personne.
