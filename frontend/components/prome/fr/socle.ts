import type { Lexique } from "./types";

/**
 * French wording for the shell of PROME: home page, rail, band, notifications,
 * loop, microphone, states, banners, sources, badges, figures and portraits.
 * French taken word for word from the site before PR 57 when it existed.
 */
export const SOCLE: Lexique = {
  exact: {
    // Home page (app/(clair)/page.tsx)
    "Version of": "Version du",
    "By Amdy and Oscar": "Par Amdy et Oscar",
    "Every breakdown makes Brévane smarter.": "Chaque panne rend Brévane plus intelligente.",
    "Today, it is forgotten.": "Aujourd'hui, elle l'oublie.",
    "PROME listens to every call and every visit, suggests the decision with its proof, keeps what you decide, and uses it the next time.":
      "PROME écoute chaque appel et chaque visite, propose la décision avec sa preuve, retient ce que vous décidez, et s'en sert la fois suivante.",
    "Spaces, in the order of the loop": "Espaces, dans l'ordre de la boucle",
    // Home tiles: the verb of each space (TEMPS)
    Listen: "Écouter",
    Plan: "Planifier",
    Team: "Équipe",
    "Act right": "Agir juste",
    Decide: "Décider",
    Learn: "Apprendre",
    Check: "Vérifier",

    // Layout (metadata description, in case it is ever shown)
    "PROME works beside every person at Brévane. Every breakdown makes Brévane smarter.":
      "PROME travaille à côté de chaque personne de Brévane. Chaque panne rend Brévane plus intelligente.",

    // Spaces (espaces.ts): names on the rail
    Calls: "Appels",
    Technician: "Technicien",
    Management: "Direction",
    Log: "Journal",
    Hood: "Capot",
    // Spaces: titles
    "Customer service and scheduling": "Service client et planning",
    "Logistics and management": "Logistique et direction",
    "Night log": "Journal de nuit",
    "Under the hood": "Sous le capot",
    // Spaces: what each one is for
    "During the call: the action plan and the technician to send.":
      "Pendant l'appel : le plan d'action et le technicien à envoyer.",
    "Who is where today, until when, and who is free.":
      "Qui est où aujourd'hui, jusqu'à quand, et qui est libre.",
    "Team. Who is where today, until when, and who is free.":
      "Équipe. Qui est où aujourd'hui, jusqu'à quand, et qui est libre.",
    "The day's visits, the brief, the van, the report.":
      "Les visites du jour, le brief, le camion, le rapport.",
    "One decision, with its proof.": "Une seule décision, avec sa preuve.",
    "The rules tested, kept or rejected.": "Les règles testées, gardées ou rejetées.",
    "The exam, the rights and the limits of PROME.": "L'examen, les droits et les limites de PROME.",
    // Spaces: format, shown in the rail hover preview
    Desktop: "Ordinateur",
    Phone: "Téléphone",
    "Large screen": "Grand écran",
    // Rail links: aria-label = `${titre}. ${pour}`
    "Customer service and scheduling. During the call: the action plan and the technician to send.":
      "Service client et planning. Pendant l'appel : le plan d'action et le technicien à envoyer.",
    "Technician. The day's visits, the brief, the van, the report.":
      "Technicien. Les visites du jour, le brief, le camion, le rapport.",
    "Logistics and management. One decision, with its proof.":
      "Logistique et direction. Une seule décision, avec sa preuve.",
    "Night log. The rules tested, kept or rejected.":
      "Journal de nuit. Les règles testées, gardées ou rejetées.",
    "Under the hood. The exam, the rights and the limits of PROME.":
      "Sous le capot. L'examen, les droits et les limites de PROME.",

    // Shell (Coquille.tsx) and banners (Bandeaux.tsx)
    "Simulated data": "Données simulées",
    Spaces: "Espaces",
    "PROME home": "Accueil de PROME",
    "Example taken from the Brévane dataset. The engine is not connected yet.":
      "Exemple tiré du jeu de données de Brévane. Le moteur n'est pas encore branché.",

    // Notifications (Notifications.tsx)
    "What PROME learned": "Ce que PROME a appris",
    "Nothing new yet. PROME tells you as soon as a case teaches it something.":
      "Rien de nouveau pour l'instant. PROME te prévient dès qu'un cas lui apprend quelque chose.",
    "All tested rules, in the log": "Toutes les règles testées, dans le journal",
    Close: "Fermer",

    // The loop (Boucle.tsx)
    "The loop of PROME": "La boucle de PROME",
    Suggest: "Proposer",
    "PROME follows the call, word by word.": "PROME suit l'appel, mot après mot.",
    "The part, the technician, and the proof.": "La pièce, le technicien, et la preuve.",
    "You: accept, edit or decline.": "Toi : accepter, modifier ou refuser.",
    "A rule is used only after a test on the history.":
      "Une règle ne sert qu'après un test sur l'historique.",
    ", done": ", fait",
    ", in progress": ", en cours",
    ", to come": ", à venir",
    See: "Voir",
    "the tested rules": "les règles testées",

    // Microphone (MicButton.tsx)
    "Microphone requested": "Micro demandé",
    "Allow the microphone in the browser.": "Autorise le micro dans le navigateur.",
    "Microphone on": "Micro ouvert",
    "The orb follows your voice. Nothing is recorded or sent: the engine is not yet connected to the microphone.":
      "L'orbe suit ta voix. Rien n'est enregistré ni envoyé : le moteur n'est pas encore branché au micro.",
    "Microphone off": "Micro fermé",
    "The browser did not give the microphone. Allow it, then try again.":
      "Le navigateur n'a pas donné le micro. Autorise-le, puis réessaie.",
    "Turn off the microphone": "Fermer le micro",
    "Say what you want to do": "Dis ce que tu veux faire",

    // States (Etats.tsx)
    "PROME is working": "PROME travaille",
    "That did not work": "Ça n'a pas marché",
    "Try again": "Réessayer",
    "PROME does not know": "PROME ne sait pas",
    "Field left empty:": "Case laissée vide :",
    "Question to ask:": "Question à poser :",
    "“": "«\u202f",
    "”": "\u202f»",

    // Sources (SourcesBar.tsx), labels from decision.ts
    "Sources read by PROME": "Sources lues par PROME",
    reading: "lecture",
    read: "lu",
    ", being read": ", en cours de lecture",
    ", read": ", lue",
    ", not read yet": ", pas encore lue",
    "What PROME just did": "Ce que PROME vient de faire",
    "Machine history": "Historique machine",
    "Van stock": "Stock camion",
    Contracts: "Contrats",

    // Badges (badges.tsx), labels from decision.ts
    KEPT: "GARDÉE",
    REJECTED: "REJETÉE",
    "NOT ENOUGH CASES": "PAS ASSEZ DE CAS",
    "HUMAN RULE": "RÈGLE HUMAINE",
    Measured: "Mesuré",
    Estimated: "Estimé",
    Logistics: "Logistique",
    Pending: "En attente",
    Accepted: "Acceptée",
    Edited: "Modifiée",
    Declined: "Refusée",

    // Figures (Chiffre.tsx): the visible label, the source follows in its own node
    "Source:": "Source :",
  },
  motifs: [
    // Notifications bell, aria-label with the unread count
    [/^What PROME learned: 1 new item$/, "Ce que PROME a appris : 1 nouveauté"],
    [/^What PROME learned: (.+) new items$/, "Ce que PROME a appris : $1 nouveautés"],
    // Sources: " · 5,381 rows read" (one node, the number is converted afterwards)
    [/^· (.+) rows read$/, "· $1 lignes lues"],
    // Figures: title={`Source: ${source}`}
    [/^Source: (.+)$/, "Source : $1"],
    // Portraits: title and alt
    [/^(.+) · portrait generated by AI, fictional person$/, "$1 · portrait généré par IA, personne fictive"],
    [/^Portrait of (.+) \(image generated by AI\)$/, "Portrait de $1 (image générée par IA)"],
  ],
};
