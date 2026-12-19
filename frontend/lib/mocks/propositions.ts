// Example answer of POST /api/propositions, in the format of docs/API.md.
// It is the answer of the engine itself for machine EQ-242112 on 2026-12-01,
// slot 10:00-12:00, copied as it was served online on 19.12.2026.
// Nothing is rewritten by hand.
// The type comes straight from lib/api/types.ts: if the contract changes, the build fails here.

import type { PropositionsResponse } from "@/lib/api/types";

export const propositionsExemple: PropositionsResponse = {
  moteur: "cloud",
  date: "2026-12-01",
  pieces: [
    {
      ref: "ELECV-FRI-100",
      libelle: "Électrovanne d'arrivée d'eau Frigonord 100",
      casSemblables: 108,
      casAutresMarques: 522,
      magasin: { site: "Gennevilliers", quantite: 7 },
      autreSite: { site: "Vénissieux", quantite: 0 },
      camions: [{ matricule: "E085", prenom: "Mathieu", site: "Gennevilliers", quantite: 1 }],
      disponibilite: { statut: "magasin", texte: "En stock à Gennevilliers (7)" },
    },
    {
      ref: "POMPE-FRI-100",
      libelle: "Pompe de vidange Frigonord 100",
      casSemblables: 91,
      casAutresMarques: 397,
      magasin: { site: "Gennevilliers", quantite: 3 },
      autreSite: { site: "Vénissieux", quantite: 0 },
      camions: [{ matricule: "E073", prenom: "Charlotte", site: "Gennevilliers", quantite: 1 }],
      disponibilite: { statut: "magasin", texte: "En stock à Gennevilliers (3)" },
    },
    {
      ref: "REGUL-FRI-100",
      libelle: "Régulateur électronique / carte de commande Frigonord 100",
      casSemblables: 11,
      casAutresMarques: 101,
      magasin: { site: "Gennevilliers", quantite: 12 },
      autreSite: { site: "Vénissieux", quantite: 0 },
      camions: [],
      disponibilite: { statut: "magasin", texte: "En stock à Gennevilliers (12)" },
    },
  ],
  technicien: {
    matricule: "E073",
    prenom: "Charlotte",
    raisons: [
      "Même site que le client",
      "Présent ce jour",
      "Libre sur le créneau",
      "A en camion : Pompe de vidange Frigonord 100",
    ],
  },
  options: [
    {
      type: "piece_a_bord",
      conseille: true,
      techniciens: [{ matricule: "E073", prenom: "Charlotte" }],
      raisons: [
        "Pièce probable à bord : Pompe de vidange Frigonord 100",
        "Même site que le client, Présent ce jour, Libre sur le créneau",
      ],
      limite: null,
    },
    {
      type: "habitude",
      conseille: false,
      techniciens: [{ matricule: "E087", prenom: "Océane" }],
      raisons: [
        "47 dépannages terminés sur ce type de machine (Machine à glaçons) en 12 mois",
        "Même site que le client, Présent ce jour, Libre sur le créneau",
      ],
      limite: null,
    },
    {
      type: "niveau",
      conseille: false,
      techniciens: [{ matricule: "E084", prenom: "Lucas" }],
      raisons: [
        "Niveau senior",
        "Aucune visite planifiée ce jour-là",
        "A déjà fait une visite sur cette machine",
        "Même site que le client, Présent ce jour, Libre sur le créneau",
      ],
      limite: null,
    },
  ],
  casSemblables: 293,
  recurrence: {
    regle: "piece_repetee",
    nombre: 3,
    motif: "Pompe de vidange changée 3 fois entre novembre 2025 et avril 2026",
  },
  leconsAppliquees: [
    {
      id: "trouvee-autresMarques",
      texte: "Regarder aussi les pannes des autres marques.",
      statut: "gardee",
      appliquee: true,
      gravite: null,
    },
  ],
  raison: null,
};
