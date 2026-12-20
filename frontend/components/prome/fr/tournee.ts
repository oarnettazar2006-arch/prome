import type { Lexique } from "./types";

/**
 * French wording of the technician's day (/tournee): Tournee, TourneeVisite, TourneePieces.
 * The parts, the machines and the sentences that hold their names are not here:
 * they keep the French of the files (`noter`, in TourneeNoms.ts).
 * On this screen the report is a "rapport", as on the rail. "Tu", like the rest of PROME.
 */
export const TOURNEE: Lexique = {
  exact: {
    // Page (app/(clair)/tournee/page.tsx)
    "The technician's day, on the phone": "La journée du technicien, sur le téléphone",
    "Fictional company, live calculations": "Entreprise fictive, calculs en direct",
    "Planning, brief, likely parts and van are read by the engine when the page opens.":
      "Le moteur lit le planning, le brief, les pièces probables et le camion à l'ouverture de la page.",

    // Header
    Technician: "Technicien",
    "Your day": "Ta journée",
    "PROME is reading your day.": "PROME lit ta journée.",
    "No visit yet today": "Pas encore de visite aujourd'hui",
    "A visit accepted by the planner appears here. Until then, check your van.":
      "Une visite acceptée par le planning apparaît ici. En attendant, vérifie ton camion.",
    "The engine did not answer. Try again.": "Le moteur n'a pas répondu. Réessaie.",

    // The visit
    "Your visit": "Ta visite",
    "New, sent by the planner": "Nouvelle, envoyée par le planning",
    Breakdown: "Panne",
    "Return visit": "Retour sur place",
    "Preventive visit": "Visite d'entretien",
    "Leak check": "Contrôle d'étanchéité",
    Installation: "Installation",
    "Visit before a quote": "Visite avant devis",
    "Machine to find on site": "Machine à trouver sur place",
    "Part not delivered yet, call the warehouse first": "Pièce pas encore livrée, appelle d'abord le magasin",
    "Take with you": "À emporter",
    ":": "\u00a0:",
    "I am on my way": "Je suis en route",
    "I have arrived": "Je suis sur place",
    "Download the brief": "Télécharger le brief",
    "Report approved at": "Rapport validé à",
    "Next visit": "Visite suivante",

    // The brief
    Brief: "Brief",
    "Every line comes from a past visit. No AI writes here.":
      "Chaque ligne vient d'une visite passée. Aucune IA n'écrit ici.",
    "The brief is coming.": "Le brief arrive.",
    // "{part}: replaced {n} times, last on {day}. Find the cause…": five nodes, no gender to agree.
    ": replaced": "\u00a0:",
    "times, last on": "remplacements, le dernier le",
    ". Find the cause before changing it again.": ". Cherche la cause avant d'en poser une autre.",
    "First visit on this machine since December 2024.": "Première visite sur cette machine depuis décembre 2024.",
    "Still open: the breakdown of": "Toujours ouverte : la panne du",
    "was never settled.": "n'a jamais été réglée.",
    // "Same place: the {machine} broke down {n} times in 12 months. Have a look…": five nodes.
    "Same place: the": "Au même endroit :",
    "broke down": "en panne",
    "times in 12 months. Have a look while you are there.": "fois en 12 mois. Jette un œil tant que tu y es.",
    "Last visits": "Dernières visites",
    "Listen to the brief, in French": "Écouter le brief",
    Stop: "Arrêter",
    "This device has no French voice.": "Cet appareil n'a pas de voix française.",

    // Likely parts
    "Likely parts": "Pièces probables",
    "Counted on past breakdowns of this type and this brand.":
      "Comptées sur les pannes passées de ce type et de cette marque.",
    "PROME is counting.": "PROME compte.",
    "No past case.": "Aucun cas passé.",
    "In your van:": "Dans ton camion :",
    cases: "cas",

    // The report
    Report: "Rapport",
    "Say what you did, in French. PROME fills in the report, you approve it.":
      "Dis ce que tu as fait. PROME remplit le rapport, tu le valides.",
    "I am done": "J'ai fini",
    "PROME writes the report": "PROME écrit le rapport",
    "Dictate the report": "Dicter le rapport",
    "Dictate again": "Dicter à nouveau",
    "No microphone: type it": "Pas de micro : écris-le",
    "Write the report": "Écrire le rapport",
    Outcome: "Résultat",
    Fixed: "Réglé",
    "Part to order": "Pièce à commander",
    "Not fixed": "Pas réglé",
    "Quote to write": "Devis à faire",
    "Not said": "Pas dit",
    Cause: "Cause",
    Time: "Durée",
    "Parts used": "Pièces utilisées",
    "Add photos": "Ajouter des photos",
    "Pick the part first": "Choisis d'abord la pièce",
    "Approve the report": "Valider le rapport",

    // The van
    "My van": "Mon camion",
    "Find or add a part": "Chercher ou ajouter une pièce",
    "Find or add a part: pump, gasket…": "Chercher ou ajouter : pompe, joint…",
    "Corrected by you, PROME had": "Corrigé par toi, PROME avait",
    Add: "Ajouter",
    "No part with this name in the catalogue.": "Aucune pièce à ce nom dans le catalogue.",
    "Show less": "Voir moins",
    "Nothing is written in Brévane's stock.": "Rien n'est écrit dans le stock de Brévane.",

    // Ask PROME
    "Ask PROME": "Demander à PROME",
    "How did the others repair it? The answer comes from past visits, never made up.":
      "Comment les autres ont-ils réparé ? La réponse vient des visites passées, jamais inventée.",
    "Your question": "Ta question",
    "How do I repair an ice machine that no longer makes ice?":
      "Comment réparer une machine à glaçons qui ne fait plus de glace ?",
    Ask: "Demander",
    "PROME is reading the visits": "PROME lit les visites",
    "past repairs": "réparations passées",
    "of the same breakdown": "de la même panne",
    "on this type of machine": "sur ce type de machine",
    "Check in this order:": "Vérifie dans cet ordre :",
    "No past repair found.": "Aucune réparation passée trouvée.",
    of: "sur",
    "What colleagues wrote": "Ce que des collègues ont écrit",
    // "Fixed on {day} with: {part}": four nodes.
    "Fixed on": "Réglé le",
    "with:": "avec :",

    "Live calculations on the data of a fictional company. Your report, photos and corrections stay on this phone: PROME writes in no company tool yet.":
      "Calculs en direct sur les données d'une entreprise fictive. Ton rapport, tes photos et tes corrections restent sur ce téléphone : PROME n'écrit encore dans aucun outil de l'entreprise.",
  },
  motifs: [
    [/^(\d\d:\d\d) to (\d\d:\d\d)$/, "$1 à $2"],
    [/^On your way since (.+)\.$/, "En route depuis $1."],
    [/^On site since (.+)\.$/, "Sur place depuis $1."],
    [/^Done: (.+)$/, "Fini : $1"],
    [
      /^This machine: 1 visit by 1 technician since December 2024\.$/,
      "Cette machine : 1 visite, par 1 technicien, depuis décembre 2024.",
    ],
    [
      /^This machine: (\d+) visits by 1 technician since December 2024\.$/,
      "Cette machine : $1 visites, par 1 technicien, depuis décembre 2024.",
    ],
    [
      /^This machine: (\d+) visits? by (\d+) technicians since December 2024\.$/,
      "Cette machine : $1 visites, par $2 techniciens, depuis décembre 2024.",
    ],
    [/^Source: visit (.+)$/, "Source : visite $1"],
    [/^In your van: (\d+)$/, "Dans ton camion : $1"],
    [/^Not in your van\. (.+) warehouse: (\d+)$/, "Pas dans ton camion. Magasin de $1 : $2"],
    [/^Photo (\d+) of the visit$/, "Photo $1 de la visite"],
    [
      /^(\d+) parts, as PROME reads them in the stock file\. Wrong\? Correct it\.$/,
      "$1 pièces, d'après le fichier de stock. Une erreur ? Corrige-la.",
    ],
    [/^See all (\d+) references$/, "Voir les $1 références"],
    [/^1 correction kept on this phone\.$/, "1 correction gardée sur ce téléphone."],
    [/^(\d+) corrections kept on this phone\.$/, "$1 corrections gardées sur ce téléphone."],
    // The counter of a part, read by a screen reader.
    [/^Remove one: (.+)$/, "Enlever un : $1"],
    [/^Add one: (.+)$/, "Ajouter un : $1"],
  ],
};
