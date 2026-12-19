// Example answer of POST /api/appels, in the format of docs/API.md (v1.7).
// The route is not served yet: this call is an example, written for the screen.
// Client, town, machine, type, brand and contract come from the dataset
// (clients_idf_sellsy.csv, parc_equipements.csv, contrats_maintenance.csv).
// The type comes straight from lib/api/types.ts: if the contract changes, the build fails here.

import type { AppelsResponse } from "@/lib/api/types";

export const appelExemple: AppelsResponse = {
  moteur: "cloud",
  transcription:
    "Bonjour, c'est Crêpes & Co à Nanterre. Plus de glaçons, on a un événement ce soir. C'est encore la machine à glaçons sur le toit.",
  fiche: {
    client: { id: "CLI-21741", nom: "Crêpes & Co Sud 50", ville: "Nanterre", sousContrat: false },
    machine: { id: "EQ-242112", type: "Machine à glaçons", marque: "Frigonord" },
    symptome: "plus de glaçons",
  },
  gravite: {
    niveau: "P1",
    raisons: ["Panne totale", "9 pannes sur cette machine depuis mars 2025"],
  },
  questionsAPoser: [],
};
