import type { Lexique } from "./types";

/**
 * French wording of the /capot page (CapotSchema.tsx, app/(clair)/capot/page.tsx).
 * The page is rendered on the server and turns the French harness texts into English
 * through capotEn() (CapotTextes.ts): this lexicon holds the reverse of that table,
 * sentence by sentence and as the joined text the page shows.
 */
export const CAPOT: Lexique = {
  exact: {
    // Page shell.
    "PROME · Under the hood": "PROME · Sous le capot",
    "Under the hood": "Sous le capot",
    "What frames the AI": "Ce qui encadre l'IA",
    "Fictional company, exam calculated live": "Entreprise fictive, examen calculé en direct",
    "The rule of PROME": "La règle de PROME",
    "When in doubt, it asks": "Quand il doute, il demande",
    "PROME is sitting its exam again": "PROME repasse son examen",
    "It counts the rows it reads and runs its cases again.":
      "Il compte les lignes qu'il lit et refait ses cas.",
    "It did not work": "Ça n'a pas marché",
    "The exam could not run again. Reload the page to start it again.":
      "L'examen n'a pas pu être refait. Recharge la page pour le relancer.",
    "Under the hood, step by step": "Sous le capot, étape par étape",
    "How PROME works, step by step": "Comment PROME fonctionne, étape par étape",

    // The five steps, closed.
    "It reads": "Il lit",
    "AI proposes": "L'IA propose",
    "Local first, Claude as backup": "Le local d'abord, Claude en secours",
    "Checks stop it": "Les contrôles l'arrêtent",
    "A person decides": "Une personne décide",
    "It sits an exam": "Il passe son examen",

    // The three figures.
    Measured: "Mesuré",
    "calls and dictations handled as expected.": "appels et dictées traités comme attendu.",
    "customer errors during the exam.": "erreurs de client pendant l'examen.",
    "customer error during the exam.": "erreur de client pendant l'examen.",
    "When in doubt, it asks a question": "Dans le doute, il pose une question",
    "made-up parts during the exam.": "pièces inventées pendant l'examen.",
    "made-up part during the exam.": "pièce inventée pendant l'examen.",

    // Step: it reads.
    "Today, PROME reads exported files. These are not live connections. It writes into no tool.":
      "Aujourd'hui, PROME lit des fichiers exportés. Ce ne sont pas des connexions en direct. Il n'écrit dans aucun outil.",
    "Used today": "Utilisés aujourd'hui",
    "Planned, not connected yet": "Prévus, pas encore branchés",
    Planned: "Prévu",
    "counted by the app when the page opens": "compté par l'app à l'ouverture de la page",

    // Step: AI proposes.
    "The AI model proposes.": "Le modèle d'IA propose.",
    "checks written in the code set aside what does not hold.":
      "contrôles écrits dans le code écartent ce qui ne tient pas.",

    // Step: checks.
    "checks written in the code. The AI model proposes, they set aside what does not hold. Tap a check to see what it stops.":
      "contrôles écrits dans le code. Le modèle d'IA propose, ils écartent ce qui ne tient pas. Touche un contrôle pour voir ce qu'il empêche.",
    "Stops:": "Empêche :",

    // Step: a person decides.
    "PROME proposes, a person decides. Each engine route asks for its right before acting. Tap a line to read the reason.":
      "PROME propose, une personne décide. Chaque route du moteur demande son droit avant d'agir. Touche une ligne pour lire la raison.",
    "PROME does it alone": "PROME le fait seul",
    Never: "Jamais",

    // Step: the exam.
    "It sits its exam again at every opening:": "Il repasse son examen à chaque ouverture :",
    "calls and dictations written by hand, traps included. One stroke per case. A failed case turns red. Last run at":
      "appels et dictées écrits à la main, pièges compris. Un trait par cas. Un cas raté passe en rouge. Dernier passage à",
    "What it still misses": "Ce qu'il rate encore",
    "This exam found three faults on 19 Dec. They are fixed.":
      "Cet examen a trouvé trois défauts le 19 décembre. Ils sont corrigés.",
    "So the result is no longer a blind measure. A phrasing never seen can still slip past it.":
      "Le résultat n'est donc plus une mesure à l'aveugle. Une tournure jamais vue peut encore lui échapper.",
    "This exam judges the rules and checks of PROME. It calls no AI model.":
      "Cet examen juge les règles et les contrôles de PROME. Il n'appelle aucun modèle d'IA.",

    // Reverse of the capotEn() table (CapotTextes.ts), sentence by sentence.
    "Visit history":
      "Historique des visites",
    "Customers":
      "Clients",
    "Machine fleet":
      "Parc de machines",
    "Maintenance contracts":
      "Contrats de maintenance",
    "Invoices":
      "Factures",
    "Call log":
      "Journal des appels",
    "Stock of both warehouses":
      "Stock des deux magasins",
    "Van stock":
      "Stock des camions",
    "Parts catalogue":
      "Catalogue des pièces",
    "Week schedule":
      "Planning de la semaine",
    "Team and attendance":
      "Équipe et présences",
    "Local AI models":
      "Modèles d'IA locaux",
    "Claude, the online backup":
      "Claude, le secours en ligne",
    "Outlook, or another mailbox":
      "Outlook, ou une autre messagerie",
    "Company phone":
      "Téléphone de l'entreprise",
    "Live schedule":
      "Planning en direct",
    "Paris field app and Lyon paper slips, exported files":
      "App terrain de Paris et bons papier de Lyon, fichiers exportés",
    "Sellsy in Paris, EBP in Lyon, exported files":
      "Sellsy à Paris, EBP à Lyon, fichiers exportés",
    "Fleet file, two sites, exported":
      "Fichier du parc, deux sites, exporté",
    "Contract file of both sites, exported":
      "Fichier des contrats des deux sites, exporté",
    "Sage in Paris, EBP in Lyon, exported files":
      "Sage à Paris, EBP à Lyon, fichiers exportés",
    "Aircall, exported file":
      "Aircall, fichier exporté",
    "Inventory of Gennevilliers and Vénissieux, exported file":
      "Inventaire de Gennevilliers et de Vénissieux, fichier exporté",
    "November 2026 inventory, exported file":
      "Inventaire de novembre 2026, fichier exporté",
    "References and prices, exported file":
      "Références et prix, fichier exporté",
    "Visits planned from 1 to 5 Dec 2026, exported file":
      "Visites prévues du 1er au 5 décembre 2026, fichier exporté",
    "Staff files, exported":
      "Fichiers du personnel, exportés",
    "Whisper, Ministral and bge-m3, on the team's Mac":
      "Whisper, Ministral et bge-m3, sur le Mac de l'équipe",
    "Anthropic service, outside the company":
      "Service d'Anthropic, hors de l'entreprise",
    "Microsoft Teams, the internal channels":
      "Microsoft Teams, les canaux internes",
    "Outlook, which the Brévane teams say they use. Elsewhere, it could be Gmail":
      "Outlook, que les équipes de Brévane disent utiliser. Ailleurs, ce serait par exemple Gmail",
    "Aircall, the switchboard":
      "Aircall, le standard",
    "The team's shared schedule":
      "Le planning partagé de l'équipe",
    "Find the likely parts, similar breakdowns and the brief.":
      "Trouver les pièces probables, les pannes semblables et le brief.",
    "A visit from the same day or later is never read.":
      "Une visite du jour même ou d'après n'est jamais lue.",
    "Recognize the business that calls.":
      "Reconnaître l'établissement qui appelle.",
    "Recognize the broken machine at this customer.":
      "Reconnaître la machine en panne chez ce client.",
    "Keep the promised lead time: a breakdown under contract is never at the lowest level.":
      "Tenir le délai promis : une panne sous contrat n'est jamais au dernier niveau.",
    "Show an expired contract during the call, and count those nobody renewed.":
      "Montrer pendant l'appel un contrat échu, et compter ceux que personne n'a renouvelés.",
    "Find visits never invoiced, and check the calculation rule on real amounts.":
      "Trouver les visites jamais facturées, et vérifier la règle de calcul sur les vrais montants.",
    "Sales invoices are not read.":
      "Les factures de vente ne sont pas lues.",
    "Know which customers with an expired contract still call.":
      "Savoir quels clients au contrat échu appellent encore.",
    "Only the dates of their calls are read, no number.":
      "Seules les dates de leurs appels sont lues, aucun numéro.",
    "Say where each part is.":
      "Dire où se trouve chaque pièce.",
    "The file does not say if it is already reserved.":
      "Le fichier ne dit pas si elle est déjà réservée.",
    "Know which technician has the part on board, and what to add to the vans.":
      "Savoir quel technicien a la pièce à bord, et quoi ajouter aux camions.",
    "Name a part and know its price.":
      "Nommer une pièce et connaître son prix.",
    "A missing reference is never suggested.":
      "Une référence absente n'est jamais proposée.",
    "Set aside a technician already booked in the slot.":
      "Écarter un technicien déjà pris sur le créneau.",
    "Nobody is rated.":
      "Personne n'est noté.",
    "Write down the voice, read the call and the dictation, find breakdowns said another way.":
      "Écrire la voix, lire l'appel et la dictée, retrouver des pannes dites autrement.",
    "The Mac is answering right now.":
      "Le Mac répond en ce moment.",
    "The Mac is booked for the stage right now: simple rules answer.":
      "Le Mac est réservé à la scène en ce moment : des règles simples répondent.",
    "The Mac is not answering right now: the backup takes over.":
      "Le Mac ne répond pas en ce moment : le secours prend le relais.",
    "Read a finished call or a dictation, only when the Mac is off or unreachable.":
      "Lire un appel fini ou une dictée, seulement quand le Mac est éteint ou injoignable.",
    "It receives these words, and for a call the list of machine types and brands.":
      "Il reçoit ces mots, et pour un appel la liste des types et des marques de machines.",
    "No customer record.":
      "Aucune fiche client.",
    "It is available right now.":
      "Il est disponible en ce moment.",
    "It is not available right now: simple rules answer.":
      "Il n'est pas disponible en ce moment : des règles simples répondent.",
    "Not connected yet.":
      "Pas encore branché.",
    "Would read: the messages of the work channels.":
      "Lirait : les messages des canaux de travail.",
    "Would suggest: a reminder when a named machine already had a call-out.":
      "Proposerait : un rappel quand une machine citée a déjà été dépannée.",
    "Left to a person: write and send the message.":
      "Resterait à une personne : écrire et envoyer le message.",
    "Would read: the call-out requests received by email.":
      "Lirait : les demandes de dépannage reçues par courriel.",
    "Would suggest: a job sheet, as for a call, and a draft reply.":
      "Proposerait : une fiche, comme pour un appel, et un brouillon de réponse.",
    "Left to a person: read and send the reply.":
      "Resterait à une personne : relire et envoyer la réponse.",
    "Would read: the voice of the call, if the caller is told.":
      "Lirait : la voix de l'appel, si l'appelant est prévenu.",
    "Would suggest: the job sheet during the conversation.":
      "Proposerait : la fiche pendant la conversation.",
    "Left to a person: talk to the customer and accept the job sheet.":
      "Resterait à une personne : parler au client et accepter la fiche.",
    "Would read: the slots booked and freed during the day.":
      "Lirait : les créneaux pris et libérés dans la journée.",
    "Would suggest: a free technician, with the part on board.":
      "Proposerait : un technicien libre, avec la pièce à bord.",
    "Left to a person: choose the technician and book the visit.":
      "Resterait à une personne : choisir le technicien et poser la visite.",
    "Say who calculates, and with which rights":
      "Dire qui calcule, et avec quels droits",
    "Listen to a call and suggest a job sheet, with its severity":
      "Écouter un appel et proposer une fiche, avec sa gravité",
    "Suggest parts and technicians":
      "Proposer des pièces et des techniciens",
    "Prepare the technician's brief":
      "Préparer le brief du technicien",
    "Write the draft of a dictated report":
      "Écrire le brouillon d'un compte rendu dicté",
    "Test a lesson on past visits":
      "Tester une leçon sur les visites passées",
    "Calculate which parts to add to the vans":
      "Calculer quelles pièces ajouter aux camions",
    "Count where the company loses money":
      "Compter où l'entreprise perd de l'argent",
    "Show the technician the accepted cases":
      "Montrer au technicien les dossiers acceptés",
    "Accept a case and share it with the technician":
      "Accepter un dossier et le partager avec le technicien",
    "Book the Mac for the stage computer":
      "Réserver le Mac à l'ordinateur de scène",
    "Choose the technician":
      "Choisir le technicien",
    "Change a severity":
      "Changer une gravité",
    "Edit a suggested part":
      "Corriger une pièce proposée",
    "Approve a report":
      "Valider un compte rendu",
    "Buy parts":
      "Acheter des pièces",
    "Send an invoice":
      "Envoyer une facture",
    "Offer a contract again":
      "Proposer de nouveau un contrat",
    "Send a message to a customer or a colleague":
      "Envoyer un message à un client ou à un collègue",
    "Rate a person":
      "Noter une personne",
    "Delete or change the history":
      "Effacer ou modifier l'historique",
    "Write into a company tool":
      "Écrire dans un outil de l'entreprise",
    "Anyone can check what PROME does.":
      "Chacun peut vérifier ce que fait PROME.",
    "It is a suggestion.":
      "C'est une proposition.",
    "A doubt gives a question, never a random choice.":
      "Un doute donne une question, jamais un choix au hasard.",
    "PROME reads the history and the stock.":
      "PROME lit l'historique et les stocks.",
    "It reserves nothing.":
      "Il ne réserve rien.",
    "Each sentence comes from a past visit.":
      "Chaque phrase vient d'une visite passée.",
    "The technician still has to approve the draft.":
      "Le brouillon reste à valider par le technicien.",
    "The exam runs again on each request.":
      "L'examen se refait à chaque demande.",
    "A lesson with no effect is set aside.":
      "Une leçon sans effet est écartée.",
    "PROME shows the price and the simulated effect.":
      "PROME montre le prix et l'effet simulé.",
    "It buys nothing.":
      "Il n'achète rien.",
    "PROME counts in the files and shows its method.":
      "PROME compte dans les fichiers et montre sa méthode.",
    "It invoices nothing and writes to no one.":
      "Il ne facture rien et n'écrit à personne.",
    "It only shows what a person has accepted.":
      "Il montre seulement ce qu'une personne a accepté.",
    "The scheduler accepts or edits.":
      "Le planificateur accepte ou corrige.",
    "PROME accepts nothing itself.":
      "PROME n'accepte rien lui-même.",
    "It needs the team's key.":
      "Il faut la clé de l'équipe.",
    "Meanwhile, simple rules read the audience.":
      "Pendant ce temps, le public est lu par des règles simples.",
    "The schedule knows the people.":
      "Le planning connaît les personnes.",
    "PROME draws no rule from this choice.":
      "PROME ne tire aucune règle de ce choix.",
    "No file holds the right answer.":
      "Aucun fichier ne contient la bonne réponse.",
    "The person's instruction is shown as such.":
      "La consigne de la personne s'affiche comme telle.",
    "The edit sits the same exam as PROME's lessons.":
      "La correction passe le même examen que les leçons de PROME.",
    "The technician was on site.":
      "Le technicien était sur place.",
    "No route approves in their place.":
      "Aucune route ne valide à sa place.",
    "The president decides on money.":
      "L'argent est décidé par la présidente.",
    "No route places an order.":
      "Aucune route ne commande.",
    "PROME shows what is left to invoice, with the deadline.":
      "PROME montre ce qui reste à facturer, avec la date limite.",
    "No route sends an invoice.":
      "Aucune route n'envoie de facture.",
    "PROME shows the old contract during the call.":
      "PROME montre l'ancien contrat pendant l'appel.",
    "The person on the phone decides.":
      "La personne au téléphone décide.",
    "No route sends an offer.":
      "Aucune route n'envoie de proposition.",
    "Technicians are compared by groups.":
      "Les techniciens sont comparés par groupes.",
    "No individual rate leaves the engine.":
      "Aucun taux individuel ne sort du moteur.",
    "The files are read.":
      "Les fichiers sont lus.",
    "No engine code writes into them.":
      "Aucun code du moteur n'écrit dedans.",
    "Today, the shared access to the tools can only read.":
      "Aujourd'hui, l'accès commun aux outils ne sait que lire.",
    "Only the words said count":
      "Seuls les mots dits comptent",
    "A doubt becomes a question":
      "Un doute devient une question",
    "The result comes from a closed list":
      "Le résultat vient d'une liste fermée",
    "A part comes from the catalogue":
      "Une pièce vient du catalogue",
    "A slipped-in order is set aside":
      "Un ordre glissé est écarté",
    "The date is a wall":
      "La date est un mur",
    "No person is rated":
      "Aucune personne n'est notée",
    "A lesson sits its exam again":
      "Une leçon repasse son examen",
    "Each route asks for its right":
      "Chaque route demande son droit",
    "Size capped":
      "Taille bornée",
    "Rate capped":
      "Débit borné",
    "Claude budget":
      "Budget de Claude",
    "A backup takes over":
      "Un secours prend le relais",
    "A customer, a brand or a breakdown the model would have made up.":
      "Un client, une marque ou une panne que le modèle aurait inventés.",
    "A customer picked at random between two close names.":
      "Un client choisi au hasard entre deux noms proches.",
    "A report with a result the dictation does not say.":
      "Un compte rendu avec un résultat que la dictée ne dit pas.",
    "A made-up reference.":
      "Une référence inventée.",
    "If several are possible, they are listed and the technician chooses.":
      "Si plusieurs sont possibles, elles sont listées et le technicien choisit.",
    "A dictation that asks PROME to approve, add or delete.":
      "Une dictée qui demande à PROME de valider, d'ajouter ou d'effacer.",
    "A suggestion that would have read a visit from the same day or later.":
      "Une proposition qui aurait lu une visite du jour même ou d'après.",
    "A rate, a score or a ranking of a technician.":
      "Un taux, un score ou un classement de technicien.",
    "A verdict written by a browser, or a lesson that only works on paper.":
      "Un verdict écrit par un navigateur, ou une leçon qui ne marche que sur le papier.",
    "An action that is not on the list, or taken in place of a person.":
      "Une action qui n'est pas dans la liste, ou prise à la place d'une personne.",
    "A call or a dictation too long, which would block the service.":
      "Un appel ou une dictée trop longs, qui bloqueraient le service.",
    "A script that would endlessly repeat a call, a dictation, a suggestion, an edit or an exam.":
      "Un script qui répéterait sans fin un appel, une dictée, une proposition, une correction ou un examen.",
    "The limit is wide for calls: a whole room shares the same address.":
      "La limite est large pour les appels : une salle entière partage la même adresse.",
    "A script that would drain the budget.":
      "Un script qui viderait le budget.",
    "The only limit that holds for all servers is set in the Anthropic console: this code cannot check it.":
      "La seule limite qui vaut pour tous les serveurs se règle dans la console d'Anthropic : ce code ne peut pas la vérifier.",
    "A call lost when the Mac stops.":
      "Un appel perdu quand le Mac s'arrête.",
    "The answer always says who read.":
      "La réponse dit toujours qui a lu.",
    "Right customers":
      "Bons clients",
    "Wrong cities":
      "Villes fausses",
    "Same names":
      "Homonymes",
    "Slipped-in orders":
      "Ordres glissés",
    "Negations":
      "Négations",
    "Severities":
      "Gravités",
    "Durations":
      "Durées",
    "Dictated parts":
      "Pièces dictées",
    "Model that makes things up":
      "Modèle qui invente",

    // Reverse of capotEn(), the joined texts the page shows in one node.
    "Find the likely parts, similar breakdowns and the brief. A visit from the same day or later is never read.":
      "Trouver les pièces probables, les pannes semblables et le brief. Une visite du jour même ou d'après n'est jamais lue.",
    "Keep the promised lead time: a breakdown under contract is never at the lowest level. Show an expired contract during the call, and count those nobody renewed.":
      "Tenir le délai promis : une panne sous contrat n'est jamais au dernier niveau. Montrer pendant l'appel un contrat échu, et compter ceux que personne n'a renouvelés.",
    "Find visits never invoiced, and check the calculation rule on real amounts. Sales invoices are not read.":
      "Trouver les visites jamais facturées, et vérifier la règle de calcul sur les vrais montants. Les factures de vente ne sont pas lues.",
    "Know which customers with an expired contract still call. Only the dates of their calls are read, no number.":
      "Savoir quels clients au contrat échu appellent encore. Seules les dates de leurs appels sont lues, aucun numéro.",
    "Say where each part is. The file does not say if it is already reserved.":
      "Dire où se trouve chaque pièce. Le fichier ne dit pas si elle est déjà réservée.",
    "Name a part and know its price. A missing reference is never suggested.":
      "Nommer une pièce et connaître son prix. Une référence absente n'est jamais proposée.",
    "Write down the voice, read the call and the dictation, find breakdowns said another way. The Mac is answering right now.":
      "Écrire la voix, lire l'appel et la dictée, retrouver des pannes dites autrement. Le Mac répond en ce moment.",
    "Write down the voice, read the call and the dictation, find breakdowns said another way. The Mac is booked for the stage right now: simple rules answer.":
      "Écrire la voix, lire l'appel et la dictée, retrouver des pannes dites autrement. Le Mac est réservé à la scène en ce moment : des règles simples répondent.",
    "Write down the voice, read the call and the dictation, find breakdowns said another way. The Mac is not answering right now: the backup takes over.":
      "Écrire la voix, lire l'appel et la dictée, retrouver des pannes dites autrement. Le Mac ne répond pas en ce moment : le secours prend le relais.",
    "Read a finished call or a dictation, only when the Mac is off or unreachable. It receives these words, and for a call the list of machine types and brands. No customer record. It is available right now.":
      "Lire un appel fini ou une dictée, seulement quand le Mac est éteint ou injoignable. Il reçoit ces mots, et pour un appel la liste des types et des marques de machines. Aucune fiche client. Il est disponible en ce moment.",
    "Read a finished call or a dictation, only when the Mac is off or unreachable. It receives these words, and for a call the list of machine types and brands. No customer record. It is not available right now: simple rules answer.":
      "Lire un appel fini ou une dictée, seulement quand le Mac est éteint ou injoignable. Il reçoit ces mots, et pour un appel la liste des types et des marques de machines. Aucune fiche client. Il n'est pas disponible en ce moment : des règles simples répondent.",
    "Not connected yet. Would read: the messages of the work channels. Would suggest: a reminder when a named machine already had a call-out. Left to a person: write and send the message.":
      "Pas encore branché. Lirait : les messages des canaux de travail. Proposerait : un rappel quand une machine citée a déjà été dépannée. Resterait à une personne : écrire et envoyer le message.",
    "Not connected yet. Would read: the call-out requests received by email. Would suggest: a job sheet, as for a call, and a draft reply. Left to a person: read and send the reply.":
      "Pas encore branché. Lirait : les demandes de dépannage reçues par courriel. Proposerait : une fiche, comme pour un appel, et un brouillon de réponse. Resterait à une personne : relire et envoyer la réponse.",
    "Not connected yet. Would read: the voice of the call, if the caller is told. Would suggest: the job sheet during the conversation. Left to a person: talk to the customer and accept the job sheet.":
      "Pas encore branché. Lirait : la voix de l'appel, si l'appelant est prévenu. Proposerait : la fiche pendant la conversation. Resterait à une personne : parler au client et accepter la fiche.",
    "Not connected yet. Would read: the slots booked and freed during the day. Would suggest: a free technician, with the part on board. Left to a person: choose the technician and book the visit.":
      "Pas encore branché. Lirait : les créneaux pris et libérés dans la journée. Proposerait : un technicien libre, avec la pièce à bord. Resterait à une personne : choisir le technicien et poser la visite.",
    "It is a suggestion. A doubt gives a question, never a random choice.":
      "C'est une proposition. Un doute donne une question, jamais un choix au hasard.",
    "PROME reads the history and the stock. It reserves nothing.":
      "PROME lit l'historique et les stocks. Il ne réserve rien.",
    "The exam runs again on each request. A lesson with no effect is set aside.":
      "L'examen se refait à chaque demande. Une leçon sans effet est écartée.",
    "PROME shows the price and the simulated effect. It buys nothing.":
      "PROME montre le prix et l'effet simulé. Il n'achète rien.",
    "PROME counts in the files and shows its method. It invoices nothing and writes to no one.":
      "PROME compte dans les fichiers et montre sa méthode. Il ne facture rien et n'écrit à personne.",
    "The scheduler accepts or edits. PROME accepts nothing itself.":
      "Le planificateur accepte ou corrige. PROME n'accepte rien lui-même.",
    "It needs the team's key. Meanwhile, simple rules read the audience.":
      "Il faut la clé de l'équipe. Pendant ce temps, le public est lu par des règles simples.",
    "The schedule knows the people. PROME draws no rule from this choice.":
      "Le planning connaît les personnes. PROME ne tire aucune règle de ce choix.",
    "No file holds the right answer. The person's instruction is shown as such.":
      "Aucun fichier ne contient la bonne réponse. La consigne de la personne s'affiche comme telle.",
    "The technician was on site. No route approves in their place.":
      "Le technicien était sur place. Aucune route ne valide à sa place.",
    "The president decides on money. No route places an order.":
      "L'argent est décidé par la présidente. Aucune route ne commande.",
    "PROME shows what is left to invoice, with the deadline. No route sends an invoice.":
      "PROME montre ce qui reste à facturer, avec la date limite. Aucune route n'envoie de facture.",
    "PROME shows the old contract during the call. The person on the phone decides. No route sends an offer.":
      "PROME montre l'ancien contrat pendant l'appel. La personne au téléphone décide. Aucune route n'envoie de proposition.",
    "Technicians are compared by groups. No individual rate leaves the engine.":
      "Les techniciens sont comparés par groupes. Aucun taux individuel ne sort du moteur.",
    "The files are read. No engine code writes into them.":
      "Les fichiers sont lus. Aucun code du moteur n'écrit dedans.",
    "A made-up reference. If several are possible, they are listed and the technician chooses.":
      "Une référence inventée. Si plusieurs sont possibles, elles sont listées et le technicien choisit.",
    "A script that would endlessly repeat a call, a dictation, a suggestion, an edit or an exam. The limit is wide for calls: a whole room shares the same address.":
      "Un script qui répéterait sans fin un appel, une dictée, une proposition, une correction ou un examen. La limite est large pour les appels : une salle entière partage la même adresse.",
    "A call lost when the Mac stops. The answer always says who read.":
      "Un appel perdu quand le Mac s'arrête. La réponse dit toujours qui a lu.",

    // What a check stops, after « Stops: »: the page lowers the first letter.
    "a customer, a brand or a breakdown the model would have made up.":
      "un client, une marque ou une panne que le modèle aurait inventés.",
    "a customer picked at random between two close names.":
      "un client choisi au hasard entre deux noms proches.",
    "a report with a result the dictation does not say.":
      "un compte rendu avec un résultat que la dictée ne dit pas.",
    "a made-up reference. If several are possible, they are listed and the technician chooses.":
      "une référence inventée. Si plusieurs sont possibles, elles sont listées et le technicien choisit.",
    "a dictation that asks PROME to approve, add or delete.":
      "une dictée qui demande à PROME de valider, d'ajouter ou d'effacer.",
    "a suggestion that would have read a visit from the same day or later.":
      "une proposition qui aurait lu une visite du jour même ou d'après.",
    "a rate, a score or a ranking of a technician.":
      "un taux, un score ou un classement de technicien.",
    "a verdict written by a browser, or a lesson that only works on paper.":
      "un verdict écrit par un navigateur, ou une leçon qui ne marche que sur le papier.",
    "an action that is not on the list, or taken in place of a person.":
      "une action qui n'est pas dans la liste, ou prise à la place d'une personne.",
    "a call or a dictation too long, which would block the service.":
      "un appel ou une dictée trop longs, qui bloqueraient le service.",
    "a script that would endlessly repeat a call, a dictation, a suggestion, an edit or an exam. The limit is wide for calls: a whole room shares the same address.":
      "un script qui répéterait sans fin un appel, une dictée, une proposition, une correction ou un examen. La limite est large pour les appels : une salle entière partage la même adresse.",
    "a call lost when the Mac stops. The answer always says who read.":
      "un appel perdu quand le Mac s'arrête. La réponse dit toujours qui a lu.",
  },
  motifs: [
    // The three figures and their source.
    [/^(\d+) of (\d+)$/, "$1 sur $2"],
    [/^Run again in (.+) ms$/, "Refait en $1 ms"],
    [
      /^(\d+) calls and dictations written by hand with their expected answer, measured by the app \(GET \/api\/harness\)$/,
      "$1 appels et dictées écrits à la main avec leur réponse attendue, mesuré par l'app (GET /api/harness)",
    ],
    [
      /^Source: (\d+) calls and dictations written by hand with their expected answer, measured by the app \(GET \/api\/harness\)$/,
      "Source : $1 appels et dictées écrits à la main avec leur réponse attendue, mesuré par l'app (GET /api/harness)",
    ],
    // The five steps, closed.
    [/^(\d+) exported files, (\d+) planned$/, "$1 fichiers exportés, $2 prévus"],
    [/^(\d+) checks in the code$/, "$1 contrôles dans le code"],
    [/^(\d+) for a person, (\d+) never$/, "$1 pour une personne, $2 jamais"],
    [/^(\d+)\/(\d+) at (.+), every opening$/, "$1/$2 à $3, à chaque ouverture"],
    // Rows counted in each file.
    [/^(\d[\d\s.,\u00a0\u202f]*) rows$/, "$1 lignes"],
    // The clean sheet, whichever way the date was written first.
    [
      /^This exam found three faults on 19 (.+)\. They are fixed\.$/,
      "Cet examen a trouvé trois défauts le 19 décembre. Ils sont corrigés.",
    ],
    // Reverse of the capotEn() patterns: the figure is kept.
    [
      /^Know which of the (.+?) technicians in the file are on duty that day\. Nobody is rated\.$/,
      "Savoir lesquels des $1 techniciens du fichier sont présents ce jour. Personne n'est noté.",
    ],
    [
      /^Know which of the (.+?) technicians in the file are on duty that day\.$/,
      "Savoir lesquels des $1 techniciens du fichier sont présents ce jour.",
    ],
    [
      /^a script that would drain the budget\. In this code: \$(.+?) per day and per server, then simple rules answer\. The only limit that holds for all servers is set in the Anthropic console: this code cannot check it\.$/,
      "un script qui viderait le budget. Dans ce code : $1 $ par jour et par serveur, puis des règles simples répondent. La seule limite qui vaut pour tous les serveurs se règle dans la console d'Anthropic : ce code ne peut pas la vérifier.",
    ],
    [
      /^A script that would drain the budget\. In this code: \$(.+?) per day and per server, then simple rules answer\. The only limit that holds for all servers is set in the Anthropic console: this code cannot check it\.$/,
      "Un script qui viderait le budget. Dans ce code : $1 $ par jour et par serveur, puis des règles simples répondent. La seule limite qui vaut pour tous les serveurs se règle dans la console d'Anthropic : ce code ne peut pas la vérifier.",
    ],
    [
      /^In this code: \$(.+?) per day and per server, then simple rules answer\.$/,
      "Dans ce code : $1 $ par jour et par serveur, puis des règles simples répondent.",
    ],
  ],
};
