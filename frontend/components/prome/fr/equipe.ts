import type { Lexique } from "./types";

/**
 * French wording of the team screen (/equipe): the question, the answer, the day.
 * PROME's answers come in both languages from the engine, and the machines keep
 * their French name of the files (`noter` in Equipe.tsx): neither is here.
 */
export const EQUIPE: Lexique = {
  exact: {
    // Page (app/(clair)/equipe/page.tsx)
    "Scheduling · who is where, until when": "Planning · qui est où, jusqu'à quand",
    "Fictional company, live calculations": "Entreprise fictive, calculs en direct",
    "Real engine, on the event dataset. No message is sent to anyone.":
      "Vrai moteur, sur le jeu de données de l'événement. Aucun message n'est envoyé.",

    // The question
    "Ask PROME": "Demander à PROME",
    "Ask about the team": "Une question sur l'équipe",
    "Reading the planning": "PROME lit le planning",
    "Send the question to their phone": "Envoyer la question sur leur téléphone",
    "Planned, with Teams": "Prévu, avec Teams",
    "Too many questions at once. Try again in a minute.": "Trop de questions à la fois. Réessaie dans une minute.",
    "PROME could not answer. Try again.": "PROME n'a pas pu répondre. Réessaie.",

    // The answer
    "PROME asks": "PROME demande",
    "PROME answers": "PROME répond",
    "Planned visits behind this answer": "Visites prévues qui appuient cette réponse",

    // The day
    "The day of the team": "La journée de l'équipe",
    "Day, December 2026": "Jour, décembre 2026",
    Sun: "dim.",
    Mon: "lun.",
    Tue: "mar.",
    Wed: "mer.",
    Thu: "jeu.",
    Fri: "ven.",
    Sat: "sam.",
    // "Paris, December 2026 · {n} technicians at work, {n} with visits · planned times": five nodes.
    "Paris, December 2026 ·": "Paris, décembre 2026 ·",
    "technicians at work,": "techniciens au travail, dont",
    "with visits · planned times": "avec des visites · heures prévues",
    "PROME is reading the planning": "PROME lit le planning",
    "The planning did not load.": "Le planning ne s'est pas chargé.",
    "Planned visits by technician": "Visites prévues par technicien",
    Technician: "Technicien",
    "Source: interventions_planifiees.csv and planning_techniciens.csv":
      "Source : interventions_planifiees.csv et planning_techniciens.csv",

    // One line, one visit
    Refrigeration: "Froid",
    Kitchen: "Cuisine",
    "Call-out": "Dépannage",
    "Return visit": "Retour sur place",
    Maintenance: "Entretien",
    "· waiting for a part": "· attend une pièce",
    Free: "Libre",
    "Free all day": "Libre toute la journée",
  },
  motifs: [
    [/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat) 1$/, "$1 1er"],
    [/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat) (\d+)$/, "$1 $2"],
    // On a phone, the free slots hold on one line.
    [/^Free: (.+)$/, "Libre : $1"],
  ],
};
