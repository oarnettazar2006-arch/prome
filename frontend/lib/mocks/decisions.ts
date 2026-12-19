// Example decisions for the screens, until the pages call the engine.
// Every figure comes from the event dataset or from an answer of the engine
// (the three files next to this one). Checked figures: docs/brainstorm/analyse/CHIFFRES.md.
// Nothing here is invented: an unknown value is null or left out.

import type { Decision } from "@/components/prome/decision";
import { decisionDirectionDepuisApi, jourFr, milliers } from "@/components/prome/depuis-api";
import { decisionDirectionExemple } from "./decisions-direction";
import { propositionsExemple } from "./propositions";

const INTERVENTIONS = "data/interventions/interventions_idf.csv, machine EQ-242112";
const MOTEUR = `engine answer of ${jourFr(propositionsExemple.date)} (POST /api/propositions)`;

/** Lesson `trouvee-autresMarques`, as GET /api/apprentissage served it on 19.12.2026. The live figure is on /journal. */
export const PIECES_PROBABLES = {
  lecon: "trouvee-autresMarques",
  sans: "57%",
  avec: "71%",
  source: `${milliers(3865)} Paris breakdowns: lesson learned on year 1, checked on year 2 (GET /api/apprentissage)`,
};

/** Customer service and scheduling: the call from Crêpes & Co Sud 50 (CLI-21741). */
export const decisionAppel: Decision = {
  id: "exemple-appel-EQ-242112",
  salle: "exemple",
  espace: "service_client",
  horodatage: null,
  contexte: [
    { label: "EQ-242112", docId: "data/parc/parc_equipements.csv, row EQ-242112" },
    { label: "Crêpes & Co Sud 50", docId: "data/crm/clients_idf_sellsy.csv, customer CLI-21741" },
    {
      label: "No contract",
      docId: "data/contrats/contrats_maintenance.csv, no contract for CLI-21741",
    },
  ],
  detection: "Repeated breakdown: the drain pump has already been changed 3 times in under 6 months.",
  critique: true,
  preuves: [
    {
      texte: "Breakdowns on this machine since March 2025",
      valeur: "9",
      source: `${INTERVENTIONS}, type depannage`,
    },
    { texte: "Visits, return visits included", valeur: "13", source: INTERVENTIONS },
    { texte: "Different technicians", valeur: "11", source: `${INTERVENTIONS}, column technicien` },
    {
      texte: `Drain pumps fitted, from ${jourFr("2025-11-10")} to ${jourFr("2026-04-27")}`,
      valeur: "3",
      source:
        "data/interventions/pieces_utilisees.csv: INT-IDF-2025-17264, INT-IDF-2026-01837, INT-IDF-2026-04889",
    },
    {
      texte: `Last visit, ${jourFr("2026-08-19")}: customer absent`,
      valeur: "Not solved",
      source: "INT-IDF-2026-12413",
    },
    {
      texte: "Past cases on Frigonord ice machines",
      valeur: String(propositionsExemple.casSemblables),
      source: MOTEUR,
    },
  ],
  recommandation:
    "Send Charlotte: same site, free from 10:00 to 12:00, a Frigonord drain pump in their van. Ask them to find the cause before changing it a fourth time.",
  gain: PIECES_PROBABLES.avec,
  gain_detail: `of breakdowns: the part fitted was among the 3 likely parts. It was ${PIECES_PROBABLES.sans} before the lesson PROME found on its own.`,
  gain_type: "mesure",
  gain_source: PIECES_PROBABLES.source,
  suivi: "In 30 days: no new pump breakdown on EQ-242112.",
  statut: "en_attente",
  regle_source:
    "Likely part on board first, then the technician's level when the breakdown comes back. Never a score per person.",
  etapes: [
    {
      source: "appels",
      detail: "Customer recognised: Crêpes & Co Sud 50, Nanterre",
      lignes: null,
      dureeMs: null,
    },
    {
      source: "historique",
      detail: "EQ-242112: 13 visits, 11 technicians, drain pump changed 3 times",
      lignes: null,
      dureeMs: null,
    },
    {
      source: "stock",
      detail: "Likely parts: 3 out of 3 in stock at Gennevilliers",
      lignes: null,
      dureeMs: null,
    },
    {
      source: "contrats",
      detail: "No contract for this customer",
      lignes: null,
      dureeMs: null,
    },
  ],
  retient:
    "Example decision, kept on this screen only. To check in 30 days: did the pump hold?",
};

/** Logistics and management: the one decision that goes up to the president, as the engine serves it. */
export const decisionDirection: Decision = decisionDirectionDepuisApi(decisionDirectionExemple);

const { budget, mesures } = decisionDirectionExemple;
const ANNEE_2 = `year from ${jourFr(mesures.anneeMesure.debut)} to ${jourFr(mesures.anneeMesure.fin)}`;
const DIRECTION = "engine answer (GET /api/decisions/direction)";

/** Behind "See the figures", never on the home page. */
export const indicateursDirection: Array<{ libelle: string; valeur: string; source: string }> = [
  {
    libelle: "Requested parts really on board the van, Paris",
    valeur: `${Math.round(mesures.demandePresente.taux * 100)}%`,
    source: `${milliers(mesures.demandePresente.servies)} out of ${milliers(mesures.demandePresente.demandes)}, ${ANNEE_2}, ${DIRECTION}`,
  },
  {
    libelle: "Exact cost of the parts to add, before tax",
    valeur: `€${milliers(budget.coutHt)}`,
    source: `cap of €${milliers(budget.plafondHt)}, prices from catalogue_pieces.csv, ${DIRECTION}`,
  },
  {
    libelle: "Parts to add",
    valeur: `${milliers(budget.nbCouples)} in ${budget.nbCamions} vans`,
    source: `${budget.nbPieces} different references, list chosen on year 1, ${DIRECTION}`,
  },
  {
    libelle: "Breakdowns fixed on the first visit, Paris",
    valeur: "69%",
    source: "interventions_idf.csv, without the 326 duplicates (scripts rev.py and rate.py)",
  },
  {
    libelle: "Part fitted among the 3 likely parts",
    valeur: PIECES_PROBABLES.avec,
    source: `${PIECES_PROBABLES.source}. Without the lesson: ${PIECES_PROBABLES.sans}`,
  },
  {
    libelle: "Same part type fitted again on the same machine within a year",
    valeur: "283 times",
    source: "pieces_utilisees.csv, 262 machines (script recur.py)",
  },
];

/** What the estimate does not prove, in the engine's own words. */
export const limitesDirection: string[] = decisionDirectionExemple.limites;
