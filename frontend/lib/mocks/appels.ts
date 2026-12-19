// Example answer of POST /api/appels, in the format of docs/API.md.
// It is the answer of the engine itself to the sentence in `transcription`,
// copied as it was served online on 19.12.2026. Nothing is rewritten by hand.
// `moteurDetail: "regles"`: plain rules worked here, no AI model.
// The type comes straight from lib/api/types.ts: if the contract changes, the build fails here.

import type { AppelsResponse } from "@/lib/api/types";

export const appelExemple: AppelsResponse = {
  moteur: "cloud",
  moteurDetail: "regles",
  enCours: false,
  transcription:
    "Bonjour, c'est Crêpes et Co à Nanterre. Notre machine à glaçons ne fait plus de glace depuis ce matin, et on a du monde ce soir.",
  fiche: {
    client: { id: "CLI-21741", nom: "Crêpes & Co Sud 50", ville: "Nanterre", sousContrat: false },
    machine: { id: "EQ-242112", type: "Machine à glaçons", marque: "Frigonord" },
    symptome: "ne fait plus de glace",
  },
  gravite: {
    niveau: "P1",
    raisons: [
      "Panne totale",
      "6 visites en 12 mois sur cette machine",
      "Date limite du client : ce soir",
    ],
  },
  questionsAPoser: [],
  etapes: [
    { source: "Fiche", detail: "Règles, sans modèle", lignes: null, dureeMs: 11.31 },
    { source: "Clients", detail: "1 fiche proche sur 5 381", lignes: 5381, dureeMs: 87.52 },
    {
      source: "Machines",
      detail: "1 machine possible sur 3 chez ce client",
      lignes: 3,
      dureeMs: 0.39,
    },
    {
      source: "Visites",
      detail: "6 visites en 12 mois sur cette machine",
      lignes: 13,
      dureeMs: 0.28,
    },
    { source: "Gravité", detail: "P1, 3 raisons", lignes: null, dureeMs: 5.98 },
  ],
};
