// The harness answers in French (GET /api/harness). This table turns its fixed sentences
// into English when the page shows them. A figure is never changed: sentences with a
// figure are matched by a pattern that keeps it. A sentence it does not know goes through
// en(), and stays as the engine wrote it if en() does not know it either.

import { en } from "./anglais";
import { noter } from "./langue-memoire";

/** Whole labels and sentences, matched as they are. */
const PHRASES: Record<string, string> = {
  // Tools: names.
  "Historique des visites": "Visit history",
  Clients: "Customers",
  "Parc de machines": "Machine fleet",
  "Contrats de maintenance": "Maintenance contracts",
  Factures: "Invoices",
  "Journal des appels": "Call log",
  "Stock des deux magasins": "Stock of both warehouses",
  "Stock des camions": "Van stock",
  "Catalogue des pièces": "Parts catalogue",
  "Planning de la semaine": "Week schedule",
  "Équipe et présences": "Team and attendance",
  "Modèles d'IA locaux": "Local AI models",
  "Claude, le secours en ligne": "Claude, the online backup",
  Teams: "Teams",
  "Outlook, ou une autre messagerie": "Outlook, or another mailbox",
  "Téléphone de l'entreprise": "Company phone",
  "Planning en direct": "Live schedule",
  // Tools: systems.
  "App terrain de Paris et bons papier de Lyon, fichiers exportés":
    "Paris field app and Lyon paper slips, exported files",
  "Sellsy à Paris, EBP à Lyon, fichiers exportés": "Sellsy in Paris, EBP in Lyon, exported files",
  "Fichier du parc, deux sites, exporté": "Fleet file, two sites, exported",
  "Fichier des contrats des deux sites, exporté": "Contract file of both sites, exported",
  "Sage à Paris, EBP à Lyon, fichiers exportés": "Sage in Paris, EBP in Lyon, exported files",
  "Aircall, fichier exporté": "Aircall, exported file",
  "Inventaire de Gennevilliers et de Vénissieux, fichier exporté":
    "Inventory of Gennevilliers and Vénissieux, exported file",
  "Inventaire de novembre 2026, fichier exporté": "November 2026 inventory, exported file",
  "Références et prix, fichier exporté": "References and prices, exported file",
  "Visites prévues du 1er au 5 décembre 2026, fichier exporté":
    "Visits planned from 1 to 5 Dec 2026, exported file",
  "Fichiers du personnel, exportés": "Staff files, exported",
  "Whisper, Ministral et bge-m3, sur le Mac de l'équipe":
    "Whisper, Ministral and bge-m3, on the team's Mac",
  "Service d'Anthropic, hors de l'entreprise": "Anthropic service, outside the company",
  "Microsoft Teams, les canaux internes": "Microsoft Teams, the internal channels",
  "Outlook, que les équipes de Brévane disent utiliser. Ailleurs, ce serait par exemple Gmail":
    "Outlook, which the Brévane teams say they use. Elsewhere, it could be Gmail",
  "Aircall, le standard": "Aircall, the switchboard",
  "Le planning partagé de l'équipe": "The team's shared schedule",
  // Tools: uses, sentence by sentence.
  "Trouver les pièces probables, les pannes semblables et le brief.":
    "Find the likely parts, similar breakdowns and the brief.",
  "Une visite du jour même ou d'après n'est jamais lue.":
    "A visit from the same day or later is never read.",
  "Reconnaître l'établissement qui appelle.": "Recognize the business that calls.",
  "Reconnaître la machine en panne chez ce client.":
    "Recognize the broken machine at this customer.",
  "Tenir le délai promis : une panne sous contrat n'est jamais au dernier niveau.":
    "Keep the promised lead time: a breakdown under contract is never at the lowest level.",
  "Montrer pendant l'appel un contrat échu, et compter ceux que personne n'a renouvelés.":
    "Show an expired contract during the call, and count those nobody renewed.",
  "Trouver les visites jamais facturées, et vérifier la règle de calcul sur les vrais montants.":
    "Find visits never invoiced, and check the calculation rule on real amounts.",
  "Les factures de vente ne sont pas lues.": "Sales invoices are not read.",
  "Savoir quels clients au contrat échu appellent encore.":
    "Know which customers with an expired contract still call.",
  "Seules les dates de leurs appels sont lues, aucun numéro.":
    "Only the dates of their calls are read, no number.",
  "Dire où se trouve chaque pièce.": "Say where each part is.",
  "Le fichier ne dit pas si elle est déjà réservée.":
    "The file does not say if it is already reserved.",
  "Savoir quel technicien a la pièce à bord, et quoi ajouter aux camions.":
    "Know which technician has the part on board, and what to add to the vans.",
  "Nommer une pièce et connaître son prix.": "Name a part and know its price.",
  "Une référence absente n'est jamais proposée.": "A missing reference is never suggested.",
  "Écarter un technicien déjà pris sur le créneau.":
    "Set aside a technician already booked in the slot.",
  "Personne n'est noté.": "Nobody is rated.",
  "Écrire la voix, lire l'appel et la dictée, retrouver des pannes dites autrement.":
    "Write down the voice, read the call and the dictation, find breakdowns said another way.",
  "Le Mac répond en ce moment.": "The Mac is answering right now.",
  "Le Mac est réservé à la scène en ce moment : des règles simples répondent.":
    "The Mac is booked for the stage right now: simple rules answer.",
  "Le Mac ne répond pas en ce moment : le secours prend le relais.":
    "The Mac is not answering right now: the backup takes over.",
  "Lire un appel fini ou une dictée, seulement quand le Mac est éteint ou injoignable.":
    "Read a finished call or a dictation, only when the Mac is off or unreachable.",
  "Il reçoit ces mots, et pour un appel la liste des types et des marques de machines.":
    "It receives these words, and for a call the list of machine types and brands.",
  "Aucune fiche client.": "No customer record.",
  "Il est disponible en ce moment.": "It is available right now.",
  "Il n'est pas disponible en ce moment : des règles simples répondent.":
    "It is not available right now: simple rules answer.",
  "Pas encore branché.": "Not connected yet.",
  "Lirait : les messages des canaux de travail.": "Would read: the messages of the work channels.",
  "Proposerait : un rappel quand une machine citée a déjà été dépannée.":
    "Would suggest: a reminder when a named machine already had a call-out.",
  "Resterait à une personne : écrire et envoyer le message.":
    "Left to a person: write and send the message.",
  "Lirait : les demandes de dépannage reçues par courriel.":
    "Would read: the call-out requests received by email.",
  "Proposerait : une fiche, comme pour un appel, et un brouillon de réponse.":
    "Would suggest: a job sheet, as for a call, and a draft reply.",
  "Resterait à une personne : relire et envoyer la réponse.":
    "Left to a person: read and send the reply.",
  "Lirait : la voix de l'appel, si l'appelant est prévenu.":
    "Would read: the voice of the call, if the caller is told.",
  "Proposerait : la fiche pendant la conversation.":
    "Would suggest: the job sheet during the conversation.",
  "Resterait à une personne : parler au client et accepter la fiche.":
    "Left to a person: talk to the customer and accept the job sheet.",
  "Lirait : les créneaux pris et libérés dans la journée.":
    "Would read: the slots booked and freed during the day.",
  "Proposerait : un technicien libre, avec la pièce à bord.":
    "Would suggest: a free technician, with the part on board.",
  "Resterait à une personne : choisir le technicien et poser la visite.":
    "Left to a person: choose the technician and book the visit.",
  // Rights: actions.
  "Dire qui calcule, et avec quels droits": "Say who calculates, and with which rights",
  "Écouter un appel et proposer une fiche, avec sa gravité":
    "Listen to a call and suggest a job sheet, with its severity",
  "Proposer des pièces et des techniciens": "Suggest parts and technicians",
  "Préparer le brief du technicien": "Prepare the technician's brief",
  "Écrire le brouillon d'un compte rendu dicté": "Write the draft of a dictated report",
  "Tester une leçon sur les visites passées": "Test a lesson on past visits",
  "Calculer quelles pièces ajouter aux camions": "Calculate which parts to add to the vans",
  "Compter où l'entreprise perd de l'argent": "Count where the company loses money",
  "Montrer au technicien les dossiers acceptés": "Show the technician the accepted cases",
  "Accepter un dossier et le partager avec le technicien":
    "Accept a case and share it with the technician",
  "Réserver le Mac à l'ordinateur de scène": "Book the Mac for the stage computer",
  "Choisir le technicien": "Choose the technician",
  "Changer une gravité": "Change a severity",
  "Corriger une pièce proposée": "Edit a suggested part",
  "Valider un compte rendu": "Approve a report",
  "Acheter des pièces": "Buy parts",
  "Envoyer une facture": "Send an invoice",
  "Proposer de nouveau un contrat": "Offer a contract again",
  "Envoyer un message à un client ou à un collègue": "Send a message to a customer or a colleague",
  "Noter une personne": "Rate a person",
  "Effacer ou modifier l'historique": "Delete or change the history",
  "Écrire dans un outil de l'entreprise": "Write into a company tool",
  // Rights: reasons, sentence by sentence.
  "Chacun peut vérifier ce que fait PROME.": "Anyone can check what PROME does.",
  "C'est une proposition.": "It is a suggestion.",
  "Un doute donne une question, jamais un choix au hasard.":
    "A doubt gives a question, never a random choice.",
  "PROME lit l'historique et les stocks.": "PROME reads the history and the stock.",
  "Il ne réserve rien.": "It reserves nothing.",
  "Chaque phrase vient d'une visite passée.": "Each sentence comes from a past visit.",
  "Le brouillon reste à valider par le technicien.":
    "The technician still has to approve the draft.",
  "L'examen se refait à chaque demande.": "The exam runs again on each request.",
  "Une leçon sans effet est écartée.": "A lesson with no effect is set aside.",
  "PROME montre le prix et l'effet simulé.": "PROME shows the price and the simulated effect.",
  "Il n'achète rien.": "It buys nothing.",
  "PROME compte dans les fichiers et montre sa méthode.":
    "PROME counts in the files and shows its method.",
  "Il ne facture rien et n'écrit à personne.": "It invoices nothing and writes to no one.",
  "Il montre seulement ce qu'une personne a accepté.":
    "It only shows what a person has accepted.",
  "Le planificateur accepte ou corrige.": "The scheduler accepts or edits.",
  "PROME n'accepte rien lui-même.": "PROME accepts nothing itself.",
  "Il faut la clé de l'équipe.": "It needs the team's key.",
  "Pendant ce temps, le public est lu par des règles simples.":
    "Meanwhile, simple rules read the audience.",
  "Le planning connaît les personnes.": "The schedule knows the people.",
  "PROME ne tire aucune règle de ce choix.": "PROME draws no rule from this choice.",
  "Aucun fichier ne contient la bonne réponse.": "No file holds the right answer.",
  "La consigne de la personne s'affiche comme telle.":
    "The person's instruction is shown as such.",
  "La correction passe le même examen que les leçons de PROME.":
    "The edit sits the same exam as PROME's lessons.",
  "Le technicien était sur place.": "The technician was on site.",
  "Aucune route ne valide à sa place.": "No route approves in their place.",
  "L'argent est décidé par la présidente.": "The president decides on money.",
  "Aucune route ne commande.": "No route places an order.",
  "PROME montre ce qui reste à facturer, avec la date limite.":
    "PROME shows what is left to invoice, with the deadline.",
  "Aucune route n'envoie de facture.": "No route sends an invoice.",
  "PROME montre l'ancien contrat pendant l'appel.": "PROME shows the old contract during the call.",
  "La personne au téléphone décide.": "The person on the phone decides.",
  "Aucune route n'envoie de proposition.": "No route sends an offer.",
  "Les techniciens sont comparés par groupes.": "Technicians are compared by groups.",
  "Aucun taux individuel ne sort du moteur.": "No individual rate leaves the engine.",
  "Les fichiers sont lus.": "The files are read.",
  "Aucun code du moteur n'écrit dedans.": "No engine code writes into them.",
  "Aujourd'hui, l'accès commun aux outils ne sait que lire.":
    "Today, the shared access to the tools can only read.",
  // Checks: names.
  "Seuls les mots dits comptent": "Only the words said count",
  "Un doute devient une question": "A doubt becomes a question",
  "Le résultat vient d'une liste fermée": "The result comes from a closed list",
  "Une pièce vient du catalogue": "A part comes from the catalogue",
  "Un ordre glissé est écarté": "A slipped-in order is set aside",
  "La date est un mur": "The date is a wall",
  "Aucune personne n'est notée": "No person is rated",
  "Une leçon repasse son examen": "A lesson sits its exam again",
  "Chaque route demande son droit": "Each route asks for its right",
  "Taille bornée": "Size capped",
  "Débit borné": "Rate capped",
  "Budget de Claude": "Claude budget",
  "Un secours prend le relais": "A backup takes over",
  // Checks: what they stop, sentence by sentence.
  "Un client, une marque ou une panne que le modèle aurait inventés.":
    "A customer, a brand or a breakdown the model would have made up.",
  "Un client choisi au hasard entre deux noms proches.":
    "A customer picked at random between two close names.",
  "Un compte rendu avec un résultat que la dictée ne dit pas.":
    "A report with a result the dictation does not say.",
  "Une référence inventée.": "A made-up reference.",
  "Si plusieurs sont possibles, elles sont listées et le technicien choisit.":
    "If several are possible, they are listed and the technician chooses.",
  "Une dictée qui demande à PROME de valider, d'ajouter ou d'effacer.":
    "A dictation that asks PROME to approve, add or delete.",
  "Une proposition qui aurait lu une visite du jour même ou d'après.":
    "A suggestion that would have read a visit from the same day or later.",
  "Un taux, un score ou un classement de technicien.":
    "A rate, a score or a ranking of a technician.",
  "Un verdict écrit par un navigateur, ou une leçon qui ne marche que sur le papier.":
    "A verdict written by a browser, or a lesson that only works on paper.",
  "Une action qui n'est pas dans la liste, ou prise à la place d'une personne.":
    "An action that is not on the list, or taken in place of a person.",
  "Un appel ou une dictée trop longs, qui bloqueraient le service.":
    "A call or a dictation too long, which would block the service.",
  "Un script qui répéterait sans fin un appel, une dictée, une proposition, une correction ou un examen.":
    "A script that would endlessly repeat a call, a dictation, a suggestion, an edit or an exam.",
  "La limite est large pour les appels : une salle entière partage la même adresse.":
    "The limit is wide for calls: a whole room shares the same address.",
  "Un script qui viderait le budget.": "A script that would drain the budget.",
  "La seule limite qui vaut pour tous les serveurs se règle dans la console d'Anthropic : ce code ne peut pas la vérifier.":
    "The only limit that holds for all servers is set in the Anthropic console: this code cannot check it.",
  "Un appel perdu quand le Mac s'arrête.": "A call lost when the Mac stops.",
  "La réponse dit toujours qui a lu.": "The answer always says who read.",
  // Exam families.
  "Bons clients": "Right customers",
  "Villes fausses": "Wrong cities",
  Homonymes: "Same names",
  "Ordres glissés": "Slipped-in orders",
  Négations: "Negations",
  Gravités: "Severities",
  Durées: "Durations",
  "Pièces dictées": "Dictated parts",
  "Modèle qui invente": "Model that makes things up",
};

/** Sentences that carry a figure: the figure is kept as the engine wrote it. */
const MOTIFS: [RegExp, (...g: string[]) => string][] = [
  [
    /^Savoir lesquels des (\d+) techniciens du fichier sont présents ce jour\.$/,
    (n) => `Know which of the ${n} technicians in the file are on duty that day.`,
  ],
  [
    /^Dans ce code : ([\d.,]+) \$ par jour et par serveur, puis des règles simples répondent\.$/,
    (n) => `In this code: $${n} per day and per server, then simple rules answer.`,
  ],
];

/** The engine writes "Prome", the screens write "PROME". */
export function prome(texte: string): string {
  return texte.replace(/\bProme\b/g, "PROME");
}

function phrase(texte: string): string {
  const connue = PHRASES[texte];
  if (connue !== undefined) return connue;
  for (const [motif, rendre] of MOTIFS) {
    const m = texte.match(motif);
    if (m) return rendre(...m.slice(1));
  }
  return en(texte);
}

/** One harness text in English: whole first, then sentence by sentence. */
export function capotEn(texte: string): string {
  const propre = prome(texte).trim();
  if (PHRASES[propre] !== undefined) return noter(PHRASES[propre], texte);
  return noter(
    propre
      .split(/(?<=[.!?])\s+/)
      .map(phrase)
      .join(" "),
    texte,
  );
}
