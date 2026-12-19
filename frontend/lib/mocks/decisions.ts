// Example decisions for the screens, until the pages call the engine.
// Every figure comes from the event dataset or from an answer of the engine
// (the three files next to this one). Checked figures: docs/brainstorm/analyse/CHIFFRES.md.
// Nothing here is invented: an unknown value is null or left out.

import type { Decision } from "@/components/prome/decision";
import { decisionDirectionDepuisApi, jourFr, milliers } from "@/components/prome/depuis-api";
import { decisionDirectionExemple } from "./decisions-direction";
import { propositionsExemple } from "./propositions";

const INTERVENTIONS = "data/interventions/interventions_idf.csv, machine EQ-242112";
const MOTEUR = `réponse du moteur au ${jourFr(propositionsExemple.date)} (POST /api/propositions)`;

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
    {
      texte: "Cas passés sur les machines à glaçons Frigonord",
      valeur: String(propositionsExemple.casSemblables),
      source: MOTEUR,
    },
  ],
  recommandation:
    "Envoyer Mathieu : même site, présent ce jour, une pièce probable dans son camion. Prendre une pompe de vidange au magasin de Gennevilliers. Lui demander de chercher la cause avant de la changer une quatrième fois.",
  gain: "60\u00a0%",
  gain_detail: "des dépannages : la pièce posée était dans les 3 pièces probables.",
  gain_type: "mesure",
  gain_source:
    "2\u202f137 dépannages de Paris jamais vus par le moteur : appris avant le 01/06/2026, testés ensuite (59,9\u00a0%, npm run test:engine)",
  suivi: "Dans 30 jours : aucune nouvelle panne de pompe sur EQ-242112.",
  statut: "en_attente",
  regle_source:
    "Pièce probable à bord d'abord, puis le niveau du technicien quand la panne revient. Jamais de score par personne.",
  etapes: [
    {
      source: "appels",
      detail: "Client reconnu : Crêpes & Co Sud 50, Nanterre",
      lignes: null,
      dureeMs: null,
    },
    {
      source: "historique",
      detail: "EQ-242112 : 13 visites, 11 techniciens, pompe de vidange changée 3 fois",
      lignes: null,
      dureeMs: null,
    },
    {
      source: "stock",
      detail: "Pièces probables : 2 sur 3 en stock à Gennevilliers",
      lignes: null,
      dureeMs: null,
    },
    {
      source: "contrats",
      detail: "Aucun contrat pour ce client",
      lignes: null,
      dureeMs: null,
    },
  ],
  retient:
    "Cet appel rejoint l'historique de la machine EQ-242112. PROME vérifiera dans 30 jours si la pompe a tenu.",
};

/** Logistics and management: the one decision that goes up to the president, as the engine serves it. */
export const decisionDirection: Decision = decisionDirectionDepuisApi(decisionDirectionExemple);

const { budget, mesures } = decisionDirectionExemple;
const ANNEE_2 = `année du ${jourFr(mesures.anneeMesure.debut)} au ${jourFr(mesures.anneeMesure.fin)}`;
const DIRECTION = "réponse du moteur (GET /api/decisions/direction)";

/** Behind "Voir les chiffres", never on the home page. */
export const indicateursDirection: Array<{ libelle: string; valeur: string; source: string }> = [
  {
    libelle: "Pièces demandées vraiment à bord du camion, Paris",
    valeur: `${Math.round(mesures.demandePresente.taux * 100)}\u00a0%`,
    source: `${milliers(mesures.demandePresente.servies)} sur ${milliers(mesures.demandePresente.demandes)}, ${ANNEE_2}, ${DIRECTION}`,
  },
  {
    libelle: "Coût exact des pièces à ajouter, hors taxes",
    valeur: `${milliers(budget.coutHt)}\u00a0€`,
    source: `plafond de ${milliers(budget.plafondHt)}\u00a0€, prix de catalogue_pieces.csv, ${DIRECTION}`,
  },
  {
    libelle: "Pièces à ajouter",
    valeur: `${milliers(budget.nbCouples)} dans ${budget.nbCamions} camions`,
    source: `${budget.nbPieces} références différentes, liste choisie sur l'année 1, ${DIRECTION}`,
  },
  {
    libelle: "Pannes réglées au premier passage, Paris",
    valeur: "69\u00a0%",
    source: "interventions_idf.csv, sans les 326 doublons (scripts rev.py et rate.py)",
  },
  {
    libelle: "Pièce posée parmi les 3 pièces probables",
    valeur: "60\u00a0%",
    source:
      "2\u202f137 dépannages de Paris jamais vus par le moteur, appris avant le 01/06/2026 (npm run test:engine)",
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

/** What the estimate does not prove, in the engine's own words. */
export const limitesDirection: string[] = decisionDirectionExemple.limites;
