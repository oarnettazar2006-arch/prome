// Example decisions for the screens, until the engine serves them.
// Every figure comes from the event dataset. Sources: the CSV files under data/,
// and the analysis scripts of pull request 3 (docs/brainstorm/analyse/).
// Nothing here is invented: an unknown value is null or left out.

import type { Decision } from "@/components/prome/decision";

const INTERVENTIONS = "data/interventions/interventions_idf.csv, machine EQ-242112";

/** Customer service and planning: the call from Crêpes & Co Sud 50 (CLI-21741). */
export const decisionAppel: Decision = {
  id: "exemple-appel-EQ-242112",
  salle: "exemple",
  espace: "service_client",
  horodatage: null,
  contexte: [
    { label: "EQ-242112", docId: "data/parc/parc_equipements.csv, ligne EQ-242112" },
    { label: "Crêpes & Co Sud 50", docId: "data/crm/clients_idf_sellsy.csv, client CLI-21741" },
    {
      label: "Sans contrat",
      docId: "data/contrats/contrats_maintenance.csv, aucun contrat pour CLI-21741",
    },
  ],
  detection: "Panne répétée : la pompe de vidange a déjà été changée 3 fois en moins de 6 mois.",
  critique: true,
  preuves: [
    { texte: "Pannes sur cette machine depuis mars 2025", valeur: "9", source: `${INTERVENTIONS}, type depannage` },
    { texte: "Visites, retours compris", valeur: "13", source: INTERVENTIONS },
    { texte: "Techniciens différents", valeur: "11", source: `${INTERVENTIONS}, colonne technicien` },
    {
      texte: "Pompes de vidange posées, du 10/11/2025 au 27/04/2026",
      valeur: "3",
      source:
        "data/interventions/pieces_utilisees.csv : INT-IDF-2025-17264, INT-IDF-2026-01837, INT-IDF-2026-04889",
    },
    {
      texte: "Dernière visite, le 19/08/2026 : client absent",
      valeur: "Non résolue",
      source: "INT-IDF-2026-12413",
    },
  ],
  recommandation:
    "Envoyer un technicien qui a l'habitude des machines à glaçons, avec la pompe POMPE-FRI-100 prise au magasin de Gennevilliers, et lui demander de chercher la cause.",
  gain: "72\u00a0%",
  gain_detail: "des pannes réglées au premier passage avec cette règle, contre 65\u00a0% sans elle.",
  gain_type: "mesure",
  gain_source:
    "Île-de-France, règle choisie sur l'année 1, vérifiée sur l'année 2 (script quitech.py)",
  suivi: "Dans 30 jours : aucune nouvelle panne de pompe sur EQ-242112.",
  statut: "en_attente",
  regle_source: "Envoyer celui qui réussit le mieux sur ce type d'appareil (gardée)",
  etapes: [
    {
      source: "appels",
      action: "Client reconnu : Crêpes & Co Sud 50, Nanterre",
      lignes: null,
      dureeMs: null,
    },
    {
      source: "historique",
      action: "EQ-242112 : 9 pannes, 11 techniciens, 3 pompes de vidange posées",
      lignes: 13,
      dureeMs: null,
    },
    {
      source: "stock",
      action: "POMPE-FRI-100 : 3 au magasin de Gennevilliers, 1 seul camion la porte",
      lignes: null,
      dureeMs: null,
    },
    {
      source: "contrats",
      action: "Aucun contrat pour ce client",
      lignes: null,
      dureeMs: null,
    },
  ],
  retient:
    "Cet appel rejoint l'historique de la machine EQ-242112. PROME vérifiera dans 30 jours si la pompe a tenu.",
};

/** Logistics and management: the one decision that goes up to the president. */
export const decisionDirection: Decision = {
  id: "exemple-direction-camions",
  salle: "exemple",
  espace: "direction",
  horodatage: null,
  contexte: [
    { label: "Kit véhicule 2019", docId: "data/documents/kit_vehicule_2019.md" },
    { label: "Stock des camions", docId: "data/stock/stock_vehicules.csv" },
    { label: "Visites Île-de-France", docId: "data/interventions/interventions_idf.csv" },
  ],
  detection: "Les camions ne portent que 30\u00a0% des pièces demandées.",
  critique: true,
  preuves: [
    {
      texte: "Pièces demandées en année 2 et présentes dans les camions, Île-de-France",
      valeur: "30\u00a0%",
      source: "stock_vehicules.csv et pieces_utilisees.csv (script kit.py)",
    },
    {
      texte: "Lignes du kit jamais utilisées par leur technicien en deux ans",
      valeur: "2 sur 3",
      source: "stock_vehicules.csv et pieces_utilisees.csv (script kit.py)",
    },
    {
      texte: "Visites sans la bonne pièce en année 2, deux agences",
      valeur: "4\u00a0016",
      source: "interventions_idf.csv et interventions_lyon.csv (script predit.py)",
    },
  ],
  recommandation: "Ajouter 9\u00a0990\u00a0€ de pièces, réparties dans 44 camions.",
  gain: "387",
  gain_detail: "retours évités en un an.",
  gain_type: "mesure",
  gain_source:
    "Liste choisie sur l'année 1, effet mesuré sur l'année 2 (scripts budget.py et liste10k.py)",
  suivi:
    "Chaque mois : compter les retours faute de pièce, camion par camion. Sans baisse après 3 mois, la règle est retirée.",
  statut: "en_attente",
  regle_source: "Compléter les camions pour moins de 10\u00a0000\u00a0€ (gardée)",
  retient:
    "Décision notée. PROME comparera chaque mois les retours évités aux 387 mesurés sur l'historique.",
};

/** Behind "Voir les chiffres", never on the home page. */
export const indicateursDirection: Array<{ libelle: string; valeur: string; source: string }> = [
  {
    libelle: "Pannes réglées au premier passage, Paris",
    valeur: "69\u00a0%",
    source: "interventions_idf.csv, sans les 326 doublons (scripts rev.py et rate.py)",
  },
  {
    libelle: "Même pièce reposée sur la même machine en moins d'un an",
    valeur: "283 fois",
    source: "pieces_utilisees.csv, 262 machines (script recur.py)",
  },
  {
    libelle: "Machines qui retombent en panne après trois pannes",
    valeur: "58\u00a0%",
    source: "interventions_idf.csv, contre 37\u00a0% sans panne avant (script fragile.py)",
  },
];
