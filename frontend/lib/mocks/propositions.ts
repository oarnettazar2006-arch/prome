// Example answer of POST /api/propositions, in the format of docs/API.md (v1.7).
// It is the answer of the engine itself for machine EQ-242112 on 2026-12-01,
// copied as it was served on 19.12.2026. Nothing is rewritten by hand.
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
      magasin: { site: "Gennevilliers", quantite: 7 },
      autreSite: { site: "Vénissieux", quantite: 0 },
      camions: [{ matricule: "E085", prenom: "Mathieu", site: "Gennevilliers", quantite: 1 }],
      disponibilite: { statut: "magasin", texte: "En stock à Gennevilliers (7)" },
    },
    {
      ref: "POMPE-FRI-100",
      libelle: "Pompe de vidange Frigonord 100",
      casSemblables: 91,
      magasin: { site: "Gennevilliers", quantite: 3 },
      autreSite: { site: "Vénissieux", quantite: 0 },
      camions: [{ matricule: "E073", prenom: "Charlotte", site: "Gennevilliers", quantite: 1 }],
      disponibilite: { statut: "magasin", texte: "En stock à Gennevilliers (3)" },
    },
    {
      ref: "ELECV-FRI-114",
      libelle: "Électrovanne d'arrivée d'eau Frigonord 114",
      casSemblables: 9,
      magasin: { site: "Gennevilliers", quantite: 0 },
      autreSite: { site: "Vénissieux", quantite: 0 },
      camions: [{ matricule: "E104", prenom: "Romain", site: "Vénissieux", quantite: 1 }],
      disponibilite: {
        statut: "autre_site",
        texte: "Seulement dans le camion de Romain, à Vénissieux (1), autre site",
      },
    },
  ],
  technicien: {
    matricule: "E085",
    prenom: "Mathieu",
    raisons: [
      "Même site que le client",
      "Présent ce jour",
      "A en camion : Électrovanne d'arrivée d'eau Frigonord 100",
      "Panne qui revient : niveau confirmé",
    ],
  },
  options: [
    {
      type: "piece_a_bord",
      conseille: true,
      techniciens: [{ matricule: "E085", prenom: "Mathieu" }],
      raisons: [
        "Pièce probable à bord : Électrovanne d'arrivée d'eau Frigonord 100",
        "Même site que le client, Présent ce jour",
      ],
      limite: null,
    },
    {
      type: "habitude",
      conseille: false,
      techniciens: [{ matricule: "E087", prenom: "Océane" }],
      raisons: [
        "47 dépannages terminés sur ce type de machine (Machine à glaçons) en 12 mois",
        "Même site que le client, Présent ce jour",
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
        "Même site que le client, Présent ce jour",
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
  raison: null,
};
