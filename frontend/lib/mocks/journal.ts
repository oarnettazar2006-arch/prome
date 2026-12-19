// Rules PROME has tested on the two years of data, for the night log.
// Checked figures: docs/brainstorm/analyse/CHIFFRES.md and docs/brainstorm/moteur.md.
// No timestamped line is written here: the live feed stays empty until the loop really runs.

export type Hypothese = {
  id: string;
  enonce: string;
  verdict: "gardee" | "rejetee";
  /** The measure, in one line. */
  mesure: string;
  /** Measured on the data, or estimated by a simulation. */
  type: "mesure" | "estime";
  /** How it was tested. */
  methode: string;
  source: string;
};

export const hypotheses: Hypothese[] = [
  {
    id: "R-technicien-machine",
    enonce: "Renvoyer le technicien qui connaît déjà la machine",
    verdict: "rejetee",
    mesure: "69\u00a0% contre 69\u00a0% de pannes réglées au premier passage : aucune différence",
    type: "mesure",
    methode: "Île-de-France, visites où un technicien revenait sur une machine déjà vue.",
    source: "interventions_idf.csv (script quitech.py)",
  },
  {
    id: "R-technicien-type",
    enonce: "Envoyer celui qui réussit le mieux sur ce type d'appareil",
    verdict: "rejetee",
    mesure: "69,4\u00a0% contre 68,6\u00a0% à type d'appareil égal : aucune différence",
    type: "mesure",
    methode:
      "Comparé type d'appareil par type d'appareil. Le premier écart venait du mélange des types faciles et difficiles.",
    source: "interventions_idf.csv (script quitech.py)",
  },
  {
    id: "R-niveau",
    enonce: "Le niveau du technicien compte : réserver les seniors aux retours qui coûtent le plus",
    verdict: "gardee",
    mesure: "Senior 72\u00a0%, junior 63\u00a0% de pannes réglées au premier passage",
    type: "mesure",
    methode:
      "Mesuré par niveau, jamais par personne. Même écart en année 1. Senior devant junior sur 11 types d'appareil sur 12.",
    source: "interventions_idf.csv (script quitech.py)",
  },
  {
    id: "R-effet-domino",
    enonce: "Une panne en entraîne une autre chez le même client sous 30 jours",
    verdict: "rejetee",
    mesure: "24,6\u00a0% contre 24,1\u00a0% un an plus tôt ou plus tard : pas d'effet",
    type: "mesure",
    methode: "Tous les clients. À surveiller client par client.",
    source: "interventions_idf.csv (script cascade.py)",
  },
  {
    id: "R-machine-fragile",
    enonce: "Une machine déjà tombée en panne retombe plus souvent",
    verdict: "gardee",
    mesure: "58\u00a0% de rechute après trois pannes, contre 37\u00a0% sans panne",
    type: "mesure",
    methode: "Pannes de l'année 1, rechutes comptées sur l'année 2.",
    source: "interventions_idf.csv (script fragile.py)",
  },
  {
    id: "R-pieces-probables",
    enonce: "Proposer les pièces probables d'après le symptôme, le type et la marque",
    verdict: "gardee",
    mesure: "La pièce posée est dans les 3 pièces probables 60\u00a0% du temps",
    type: "mesure",
    methode:
      "Appris sur les visites d'avant le 01/06/2026, testé sur 2\u00a0137 dépannages de Paris jamais vus.",
    source: "interventions_idf.csv et pieces_utilisees.csv (npm run test:engine)",
  },
  {
    id: "R-camions-10k",
    enonce: "Compléter les camions de Paris pour moins de 10\u00a0000\u00a0€",
    verdict: "gardee",
    mesure:
      "Environ 300 retours évités par an pour 9\u00a0931\u00a0€ : 484 pièces, 15 références, 44 camions",
    type: "estime",
    methode:
      "Simulation sur l'année 2, liste choisie sur l'année 1. 398 retours sans aucune rupture, 337 avec les ruptures.",
    source:
      "interventions_idf.csv, stock_vehicules.csv et catalogue_pieces.csv (GET /api/decisions/direction)",
  },
];
