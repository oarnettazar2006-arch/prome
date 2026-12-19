// Example answer of GET /api/machines/EQ-242112/brief?date=2026-12-01,
// in the format of docs/API.md (v1.7). It is the answer of the engine itself,
// copied as it was served on 19.12.2026. Nothing is rewritten by hand.
// The type comes straight from lib/api/types.ts: if the contract changes, the build fails here.

import type { BriefResponse } from "@/lib/api/types";

export const briefExemple: BriefResponse = {
  machine: { id: "EQ-242112", type: "Machine à glaçons", marque: "Frigonord" },
  nbVisites: 13,
  nbTechniciens: 11,
  visites: [
    {
      date: "2026-04-27",
      technicien: "Mathieu",
      type: "revisite",
      resultat: "resolu",
      compteRendu: "pompe de vidange remplacé réf POMPE-FRI-142, remise en route, contrôle OK",
      source: "INT-IDF-2026-04889",
    },
    {
      date: "2026-04-27",
      technicien: "Lucas",
      type: "depannage",
      resultat: "resolu",
      compteRendu: "glaçons mal formés / eau : resserrage connexions, ok.",
      source: "INT-IDF-2026-05122",
    },
    {
      date: "2026-08-19",
      technicien: "Valérie",
      type: "depannage",
      resultat: "non_resolu",
      compteRendu: "Client absent au 2e passage, rien fait.",
      source: "INT-IDF-2026-12413",
    },
  ],
  faits: {
    nbVisites12Mois: 6,
    nbTechniciens12Mois: 5,
    piecesChangees: [
      { piece: "électrovanne d'arrivée d'eau", date: "2025-07-23", technicien: "Enzo" },
      { piece: "pompe de vidange", date: "2025-11-10", technicien: "Inès" },
      { piece: "pompe de vidange", date: "2026-02-16", technicien: "Mathieu" },
      { piece: "pompe de vidange", date: "2026-04-27", technicien: "Mathieu" },
    ],
    pieceRepetee: {
      piece: "pompe de vidange",
      fois: 3,
      derniere: "2026-04-27",
      moinsDeSixMois: true,
    },
    tantQueTuEsLa: null,
    panneNonReglee: "2026-08-19",
    sousContrat: false,
  },
  aDemander: {
    champ: "cause_panne",
    phrase: "Prends en photo la pompe de vidange en place, avec ce qui l'entoure.",
    raison: "Cette pièce a déjà été changée trois fois : une photo aide à trouver la cause.",
  },
  texteALire:
    "La pompe de vidange a été changée trois fois en moins de six mois, la dernière fois le 27 avril. Cherche la cause plutôt que de la changer encore. La panne du 19 août n'est pas réglée. Prends en photo la pompe de vidange en place, avec ce qui l'entoure.",
};
