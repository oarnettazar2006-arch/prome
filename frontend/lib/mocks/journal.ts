// Rules PROME has tested on the two years of data, for the night log.
// Measured on the event dataset by the analysis scripts of pull request 3
// (docs/brainstorm/analyse/). No timestamped line is written here: the live
// feed stays empty until the loop really runs.

export type Hypothese = {
  id: string;
  enonce: string;
  verdict: "gardee" | "rejetee";
  /** The measure, in one line. */
  mesure: string;
  /** How it was tested. */
  methode: string;
  source: string;
};

export const hypotheses: Hypothese[] = [
  {
    id: "R-technicien-machine",
    enonce: "Renvoyer le technicien qui connaît déjà la machine",
    verdict: "rejetee",
    mesure: "69 % contre 69 % de pannes réglées au premier passage : aucune différence",
    methode: "Île-de-France, visites où un technicien revenait sur une machine déjà vue.",
    source: "interventions_idf.csv (script quitech.py)",
  },
  {
    id: "R-technicien-type",
    enonce: "Envoyer celui qui réussit le mieux sur ce type d'appareil",
    verdict: "gardee",
    mesure: "72 % contre 65 % de pannes réglées au premier passage",
    methode: "Règle choisie sur l'année 1, vérifiée sur l'année 2.",
    source: "interventions_idf.csv (script quitech.py)",
  },
  {
    id: "R-effet-domino",
    enonce: "Une panne en entraîne une autre chez le même client sous 30 jours",
    verdict: "rejetee",
    mesure: "24,6 % contre 24,1 % un an plus tôt ou plus tard : pas d'effet",
    methode: "Tous les clients. À surveiller client par client.",
    source: "interventions_idf.csv (script cascade.py)",
  },
  {
    id: "R-machine-fragile",
    enonce: "Une machine déjà tombée en panne retombe plus souvent",
    verdict: "gardee",
    mesure: "58 % de rechute après trois pannes, contre 37 % sans panne",
    methode: "Pannes de l'année 1, rechutes comptées sur l'année 2.",
    source: "interventions_idf.csv (script fragile.py)",
  },
  {
    id: "R-pieces-probables",
    enonce: "Proposer les pièces probables d'après le symptôme, le type et la marque",
    verdict: "gardee",
    mesure: "La pièce posée est dans les 3 premières propositions 59 % du temps",
    methode: "Appris sur l'année 1, testé sur les 4 016 visites de l'année 2 où la pièce manquait.",
    source: "interventions et pieces_utilisees.csv, deux agences (script predit.py)",
  },
  {
    id: "R-camions-10k",
    enonce: "Compléter les camions pour moins de 10 000 €",
    verdict: "gardee",
    mesure: "387 retours évités en un an pour 9 990 € de pièces dans 44 camions",
    methode: "Liste choisie sur l'année 1, effet mesuré sur l'année 2.",
    source: "stock_vehicules.csv et pieces_utilisees.csv (scripts budget.py et liste10k.py)",
  },
];
