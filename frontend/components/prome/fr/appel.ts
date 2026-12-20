import type { Lexique } from "./types";

/**
 * French wording of the call screen (/appel): AppelC, DecisionCard, Cheminement,
 * QuestionAPoser, PiecesProbables, and the texts of their data files.
 * French taken word for word from the site before PR 57 when it existed.
 */
export const APPEL: Lexique = {
  exact: {
    // ---------- Page (app/(clair)/appel/page.tsx) ----------
    "PROME · Customer service and scheduling": "PROME · Service client et planning",
    Calls: "Appels",
    "Customer service and scheduling · one decision at a time": "Service client et planning · une décision à la fois",
    "Fictional company, live calculations": "Entreprise fictive, calculs en direct",
    "Real engine, on the event dataset. No real customer, no message sent.":
      "Vrai moteur, sur le jeu de données de l'événement. Aucun vrai client, aucun message envoyé.",

    // ---------- AppelC: the call band ----------
    "The call": "L'appel",
    "Incoming call": "Appel entrant",
    "PROME is listening": "PROME écoute",
    "PROME is choosing": "PROME choisit",
    "To decide": "À décider",
    "One question to ask": "Une question à poser",
    "Call understood": "Appel compris",
    "Waiting for a call": "En attente d'un appel",
    "Ringing. PROME picks up by itself.": "Ça sonne. PROME décroche tout seul.",
    "Play the call again": "Rejouer l'appel",
    "Play an example call": "Jouer un appel d'exemple",
    "A customer who forgets the city": "Un client qui oublie sa ville",
    "Hang up": "Raccrocher",
    "Pick up (microphone)": "Décrocher (micro)",
    Customer: "Client",
    Breakdown: "Panne",
    Severity: "Gravité",
    "Repeated breakdown": "Panne répétée",
    "How PROME reasoned": "Comment PROME a réfléchi",
    "The voice goes through the browser's service (Google in Chrome).":
      "La voix passe par le service du navigateur (Google dans Chrome).",
    "The voice is written by the team's Mac. It goes nowhere else.":
      "La voix est écrite par le Mac de l'équipe. Elle ne va nulle part ailleurs.",
    "Call read by:": "Appel lu par :",
    "local AI, on the Mac": "IA locale, sur le Mac",
    "Claude, online": "Claude, en ligne",
    "simple rules": "règles simples",
    "A lesson helped on this call": "Une leçon a servi sur cet appel",

    // ---------- AppelC: the decision table ----------
    Decision: "Décision",
    "Who to send": "Qui envoyer",
    "Who to send, compared": "Qui envoyer, en comparaison",
    "Why each one": "Pourquoi chacun",
    Advised: "Conseillé",
    "Likely part on board": "Pièce probable à bord",
    "Call-outs on this machine type": "Dépannages sur ce type de machine",
    Level: "Niveau",
    "Has visited this machine": "A déjà fait une visite sur cette machine",
    "Free in the slot": "Libre sur le créneau",
    "No visit planned that day": "Aucune visite planifiée ce jour",
    "Same site as the customer": "Même site que le client",
    "On duty that day": "Présent ce jour",
    Experienced: "Confirmé",
    in: "en",
    months: "mois",
    "Not stated by the engine": "Non indiqué par le moteur",
    "Yes.": "Oui.",
    "Not stated": "Non indiqué",
    "Part on board": "Pièce à bord",
    "Knows the machine": "Habitude de la machine",
    "Day's workload": "Charge du jour",
    "Nobody to suggest": "Personne à proposer",
    "The proposals did not arrive. The form stays in the band above.":
      "Les propositions ne sont pas arrivées. La fiche reste dans le bandeau du haut.",
    "Picking up": "PROME décroche",
    "Filling the form": "La fiche se remplit",
    "Three technicians will appear here, side by side, with the reasons of the engine.":
      "Trois techniciens vont apparaître ici, côte à côte, avec les raisons du moteur.",
    "The decision table": "Le tableau de décision",
    "Play an example call. PROME fills the form while the customer speaks, then compares three technicians here, one row per reason.":
      "Joue un appel d'exemple. PROME remplit la fiche pendant que le client parle, puis compare ici trois techniciens, une ligne par raison.",
    "Play:": "Jouer :",

    // ---------- AppelC: send, and the pair ----------
    Decline: "Refuser",
    "Edit or see details": "Modifier ou voir le détail",
    "Send someone else": "Envoyer quelqu'un d'autre",
    "Has been on this machine": "Déjà venu sur cette machine",
    Free: "Libre",
    "No other visit": "Aucune autre visite",
    "Same site": "Même site",
    "On duty": "Présent",
    Yes: "Oui",
    Clear: "Effacer",
    "The file is being prepared.": "Le dossier se prépare.",
    // "The file is on {prénom}'s phone." is three nodes, same order in French.
    "The file is on": "Le dossier est sur le téléphone de",
    "'s phone.": ".",
    "Declined. Nobody is sent.": "Refusé. Personne n'est envoyé.",
    "Edited. Your reason is noted for this call.": "Modifié. Ta raison est notée pour cet appel.",
    "PROME advises": "PROME conseille",
    "You pick": "Tu choisis",
    ". Pick another column to change.": ". Choisis une autre colonne pour changer.",
    // "Open {prénom}'s page": three nodes, "Ouvrir la page de {prénom}".
    Open: "Ouvrir la page de",
    "'s page": "",
    "Send a pair: a mentor and a second": "Envoyer un binôme : un mentor et un second",
    "House rule: a repeated breakdown is a good case to learn on.":
      "Règle de la maison : une panne répétée est un bon cas pour apprendre.",
    "Second, learns this case": "Second, apprend sur ce cas",
    "The pair is noted on this screen. The engine records the first technician.":
      "Le binôme est noté sur cet écran. Le moteur enregistre le premier technicien.",
    Details: "Détail",

    // ---------- DecisionCard ----------
    "Decision made": "Décision prise",
    "Decline noted on this screen": "Refus noté sur cet écran",
    "Edit noted on this screen": "Correction notée sur cet écran",
    "PROME suggests": "PROME propose",
    "Document:": "Document :",
    "source not given": "source non renseignée",
    Measured: "Mesuré",
    Estimated: "Estimé",
    Accept: "Accepter",
    Edit: "Modifier",
    "Nothing leaves without your click.": "Rien ne part sans ton clic.",
    "Why?": "Pourquoi ?",
    "What should change?": "Que faut-il changer ?",
    "Write a reason in a few words. PROME needs it to learn.":
      "Écris une raison en quelques mots. PROME en a besoin pour apprendre.",
    "Confirm decline": "Confirmer le refus",
    "Confirm change": "Confirmer le changement",
    Cancel: "Annuler",
    "After your decision": "Après ta décision",
    "Reopen the decision": "Rouvrir la décision",
    "Hide details": "Masquer le détail",
    "See details": "Voir le détail",
    "What PROME read": "Ce que PROME a lu",
    Proof: "Preuve",
    "See the source": "Voir la source",
    "Follow-up": "Suivi",
    "Measured effect:": "Effet mesuré :",
    Rule: "Règle",

    // ---------- decision.ts ----------
    "Customer service and scheduling": "Service client et planning",
    Technician: "Technicien",
    Logistics: "Logistique",
    Management: "Direction",
    Pending: "En attente",
    Accepted: "Acceptée",
    Edited: "Modifiée",
    Declined: "Refusée",
    "Machine history": "Historique machine",
    "Van stock": "Stock camion",
    Contracts: "Contrats",
    "Decision made on this screen. The effect is checked on the follow-up date.":
      "Décision prise sur cet écran. L'effet se vérifie à la date du suivi.",
    "Change requested. It stays on this screen, nothing has been sent yet.":
      "Changement demandé. Il reste sur cet écran, rien n'est encore parti.",
    "Declined.": "Refusé.",

    // ---------- decision-appel.ts ----------
    "severity rules of the call-out procedure (POST /api/appels)":
      "règles de gravité de la procédure de dépannage (POST /api/appels)",
    "Under contract": "Sous contrat",
    "No contract": "Sans contrat",
    "Ask them to find the cause before changing one more.":
      "Lui demander de chercher la cause avant d'en changer une de plus.",
    "Likely part on board first, then knowing the machine, then the level. Never a score per person.":
      "Pièce probable à bord d'abord, puis l'habitude de la machine et le niveau. Jamais de score par personne.",
    "Reason noted for this call. PROME never draws a rule about a person: to teach it something, correct the part just below.":
      "Raison notée pour cet appel. PROME ne tire jamais de règle sur une personne : pour lui apprendre quelque chose, corrige la pièce juste en dessous.",

    // ---------- Cheminement ----------
    "PROME is thinking": "PROME réfléchit",
    "Each step will appear here, in order, with what it read.":
      "Chaque étape s'écrira ici, dans l'ordre, avec ce qu'il a lu.",
    "PROME is searching": "PROME cherche",
    "· kept": "· retenu",

    // ---------- cheminement-donnees.ts ----------
    "Similar cases": "Cas semblables",
    "Lesson applied": "Leçon appliquée",
    "Likely parts": "Pièces probables",
    "Only one person possible in this slot.": "Une seule personne possible sur ce créneau.",
    Suggestion: "Proposition",
    "No suggestion": "Pas de proposition",
    Measure: "Mesure",
    "Van kits": "Kits des camions",
    "Shopping list": "Liste d'achat",
    Estimate: "Estimation",
    "3 calculations, from the widest to the most cautious.": "3 calculs, du plus large au plus prudent.",
    Limits: "Limites",

    // ---------- QuestionAPoser ----------
    "Question to ask the customer": "Question à poser au client",
    "PROME is unsure. Ask the customer:": "PROME doute. Demande au client :",
    "Their answer": "Sa réponse",
    Answer: "Répondre",
    "Ask it now: PROME is listening for the answer.": "Pose-la maintenant : PROME écoute la réponse.",

    // ---------- PiecesProbables ----------
    "Lesson kept": "Leçon gardée",
    "Human instruction": "Consigne humaine",
    "Lesson rejected": "Leçon rejetée",
    "Not enough cases": "Pas assez de cas",
    "The correction was not sent. Try again.": "La correction n'est pas partie. Réessaie.",
    "Likely parts, and where they are": "Pièces probables, et où elles sont",
    "of past breakdowns: the part fitted was in the top 3. It was":
      "des pannes passées : la pièce posée était dans les 3 premières. C'était",
    "before the lesson PROME found on its own.": "avant la leçon que PROME a trouvée seul.",
    // "{n} case{s}": nodes "case" and "s". French "cas" has no plural mark.
    case: "cas",
    s: "",
    "It is this one": "C'est celle-ci",
    Why: "Pourquoi",
    "first?": "d'abord ?",
    "It makes a noise before it stops": "Elle fait du bruit avant de s'arrêter",
    "PROME is testing": "PROME teste",
    "Test on the history": "Tester sur l'historique",

    // ---------- lib/mocks/decisions.ts: example decision of the call ----------
    "Repeated breakdown: the drain pump has already been changed 3 times in under 6 months.":
      "Panne répétée : la pompe de vidange a déjà été changée 3 fois en moins de 6 mois.",
    "Breakdowns on this machine since March 2025": "Pannes sur cette machine depuis mars 2025",
    "Visits, return visits included": "Déplacements, retours compris",
    "Different technicians": "Techniciens différents",
    "Not solved": "Non résolue",
    "Past cases on Frigonord ice machines": "Cas passés sur les machines à glaçons Frigonord",
    "Send Charlotte: same site, free from 10:00 to 12:00, a Frigonord drain pump in their van. Ask them to find the cause before changing it a fourth time.":
      "Envoyer Charlotte : même site, libre de 10 h à 12 h, une pompe de vidange Frigonord dans son camion. Lui demander de chercher la cause avant de la changer une quatrième fois.",
    "Send Charlotte: same site, free from 10:00 to 12:00, a Frigonord drain pump in their van.":
      "Envoyer Charlotte : même site, libre de 10 h à 12 h, une pompe de vidange Frigonord dans son camion.",
    "Ask them to find the cause before changing it a fourth time.":
      "Lui demander de chercher la cause avant de la changer une quatrième fois.",
    "In 30 days: no new pump breakdown on EQ-242112.": "Dans 30 jours : aucune nouvelle panne de pompe sur EQ-242112.",
    "Likely part on board first, then the technician's level when the breakdown comes back. Never a score per person.":
      "Pièce probable à bord d'abord, puis le niveau du technicien quand la panne revient. Jamais de score par personne.",
    "Customer recognised: Crêpes & Co Sud 50, Nanterre": "Client reconnu : Crêpes & Co Sud 50, Nanterre",
    "EQ-242112: 13 visits, 11 technicians, drain pump changed 3 times":
      "EQ-242112 : 13 déplacements, 11 techniciens, pompe de vidange changée 3 fois",
    "Likely parts: 3 out of 3 in stock at Gennevilliers": "Pièces probables : 3 sur 3 en stock à Gennevilliers",
    "No contract for this customer": "Aucun contrat pour ce client",
    "Example decision, kept on this screen only. To check in 30 days: did the pump hold?":
      "Décision d'exemple, gardée sur cet écran seulement. À vérifier dans 30 jours : la pompe a-t-elle tenu ?",

    // ---------- lib/mocks/decisions.ts: Management indicators ----------
    "Requested parts really on board the van, Paris": "Pièces demandées vraiment à bord du camion, Paris",
    "Exact cost of the parts to add, before tax": "Coût exact des pièces à ajouter, hors taxes",
    "Parts to add": "Pièces à ajouter",
    "Breakdowns fixed on the first visit, Paris": "Pannes réglées au premier passage, Paris",
    "interventions_idf.csv, without the 326 duplicates (scripts rev.py and rate.py)":
      "interventions_idf.csv, sans les 326 doublons (scripts rev.py et rate.py)",
    "Part fitted among the 3 likely parts": "Pièce posée parmi les 3 pièces probables",
    "Same part type fitted again on the same machine within a year":
      "Même type de pièce reposé sur la même machine en moins d'un an",
  },
  motifs: [
    // ---------- AppelC ----------
    [/^Send (\S+) with (\S+)$/, "Envoyer $1 avec $2"],
    [/^Send (.+)\.$/, "Envoyer $1."],
    [/^Send (.+)$/, "Envoyer $1"],
    [
      /^Part fitted among the 3 likely parts: (\S+) before, (\S+) since\. PROME found it alone\.$/,
      "Pièce posée parmi les 3 pièces probables : $1 avant, $2 depuis. PROME l'a trouvée seul.",
    ],
    [
      /^(.+)\. Source: severity rules of the repair procedure \(POST \/api\/appels\)$/,
      "$1. Source : règles de gravité de la procédure de dépannage (POST /api/appels)",
    ],
    [/^(.+)\. Source: engine answer \(POST \/api\/propositions\)$/, "$1. Source : réponse du moteur (POST /api/propositions)"],
    [
      /^(.+), engine answer \(POST \/api\/propositions\), data\/interventions$/,
      "$1, réponse du moteur (POST /api/propositions), data/interventions",
    ],
    // Summary of the reasoning panel: engine count, then the measured answer time.
    [
      /^(\S+) lines read in (\S+)\sms by the engine\. Answer shown in less than 0\.1\ss, network included\.$/,
      "$1 lignes lues en $2 ms par le moteur. Réponse affichée en moins de 0.1 s, réseau compris.",
    ],
    [
      /^(\S+) lines read in (\S+)\sms by the engine\. Answer shown in (\S+)\ss, network included\.$/,
      "$1 lignes lues en $2 ms par le moteur. Réponse affichée en $3 s, réseau compris.",
    ],
    [/^(\S+) lines? read in (\S+)\sms by the engine\.$/, "$1 lignes lues en $2 ms par le moteur."],

    // ---------- Cheminement ----------
    [/^(\d+) of (\d+)$/, "$1 sur $2"],
    [/^1 step$/, "1 étape"],
    [/^(\d+) steps$/, "$1 étapes"],

    // ---------- cheminement-donnees.ts ----------
    [/^(\S+) lines? · (\S+)\sms$/, "$1 lignes · $2 ms"],
    [/^1 line$/, "1 ligne"],
    [/^(\S+) lines$/, "$1 lignes"],
    [/^(\S+) breakdowns? on this machine type and this brand\.$/, "$1 pannes sur ce type de machine et cette marque."],
    [/^(\S+) parts? drawn from past cases\.$/, "$1 pièces tirées des cas passés."],
    [/^(\S+) cases?, (\S+) on other brands\. (.+)$/, "$1 cas, $2 sur d'autres marques. $3"],
    [/^(\d+) ways to choose, compared\.$/, "$1 façons de choisir, comparées."],
    [/^Part on board: (.+)$/, "Pièce à bord : $1"],
    [/^Knows the machine: (.+)$/, "Habitude de la machine : $1"],
    [/^Level: (.+)$/, "Niveau : $1"],
    [/^Day's workload: (.+)$/, "Charge du jour : $1"],
    [/^(\S+) parts on board out of (\S+) requested, or (\S+)\.$/, "$1 pièces à bord sur $2 demandées, soit $3."],
    [/^(\S+) kit parts on board out of (\S+), or (\S+)\.$/, "$1 pièces de kit à bord sur $2, soit $3."],
    [
      /^(\S+) references chosen over year\s1, or (\S+) parts in (\S+) vans\.$/,
      "$1 références choisies sur l'année 1, soit $2 pièces dans $3 camions.",
    ],
    [/^from (.+) to (.+)$/, "du $1 au $2"],
    [/^(€\S+) out of (€\S+)$/, "$1 sur $2"],
    [/^Ideal: (\S+) return visits$/, "Idéal : $1 retours"],
    [/^With stock-outs: (\S+) return visits$/, "Avec les ruptures : $1 retours"],
    [/^Cautious: (\S+) return visits$/, "Prudent : $1 retours"],
    [/^(\d+) limits stated with the estimate\.$/, "$1 limites dites avec l'estimation."],
    [/^Calculated by the engine on (\d+) files of the dataset\.$/, "Calculé par le moteur sur $1 fichiers du jeu de données."],

    // ---------- DecisionCard and decision.ts ----------
    [/^Decision: (.+)$/, "Décision : $1"],
    [/^Document: (.+)$/, "Document : $1"],
    [
      /^Change requested: "(.+)"\. It stays on this screen, nothing has been sent yet\.$/,
      "Changement demandé : « $1 ». Il reste sur cet écran, rien n'est encore parti.",
    ],
    [
      /^Declined: "(.+)"\. The reason stays on this screen, nothing has been sent yet\.$/,
      "Refusé : « $1 ». La raison reste sur cet écran, rien n'est encore parti.",
    ],
    [/^(.+) at (\d\d:\d\d)$/, "$1 à $2"],

    // ---------- decision-appel.ts ----------
    [/^engine answer of (.+) \(POST \/api\/propositions\)$/, "réponse du moteur au $1 (POST /api/propositions)"],
    // "data/interventions, engine answer of …", then "POMPE-FRI-100, In stock at Gennevilliers (3), engine answer of …".
    [/^(\S+), engine answer of (.+) \(POST \/api\/propositions\)$/, "$1, réponse du moteur au $2 (POST /api/propositions)"],
    [/^([A-Z]\S+), (.+), engine answer of (.+) \(POST \/api\/propositions\)$/, "$1, $2, réponse du moteur au $3 (POST /api/propositions)"],
    [/^Past breakdowns, (.+)$/, "Pannes passées, $1"],
    [/^(\S+) cases?$/, "$1 cas"],
    [/^data\/parc\/parc_equipements\.csv, row (.+)$/, "data/parc/parc_equipements.csv, ligne $1"],
    [/^data\/crm, customer (.+)$/, "data/crm, client $1"],
    [/^data\/contrats\/contrats_maintenance\.csv, customer (.+)$/, "data/contrats/contrats_maintenance.csv, client $1"],
    [/^Repeated breakdown: (.+)$/, "Panne répétée : $1"],
    [/^(.+): breakdown to be specified\.$/, "$1 : panne à préciser."],
    [/^Note: (.+)$/, "À savoir : $1"],
    [/^In 30 days: no new breakdown on (.+)\.$/, "Dans 30 jours : aucune nouvelle panne sur $1."],
    [
      /^The planner sends (.+) \(part on board\)\. The file carries the machine, the breakdown and the parts to take\.$/,
      "Le planning envoie $1 (pièce à bord). Le dossier porte la machine, la panne et les pièces à prendre.",
    ],
    [
      /^The planner sends (.+) \(knows the machine\)\. The file carries the machine, the breakdown and the parts to take\.$/,
      "Le planning envoie $1 (habitude de la machine). Le dossier porte la machine, la panne et les pièces à prendre.",
    ],
    [
      /^The planner sends (.+) \(level\)\. The file carries the machine, the breakdown and the parts to take\.$/,
      "Le planning envoie $1 (niveau). Le dossier porte la machine, la panne et les pièces à prendre.",
    ],
    [
      /^The planner sends (.+) \(day's workload\)\. The file carries the machine, the breakdown and the parts to take\.$/,
      "Le planning envoie $1 (charge du jour). Le dossier porte la machine, la panne et les pièces à prendre.",
    ],

    // ---------- PiecesProbables ----------
    [/^Lesson kept after your correction$/, "Leçon gardée après ta correction"],
    [/^Human instruction after your correction$/, "Consigne humaine après ta correction"],
    [/^Lesson rejected after your correction$/, "Leçon rejetée après ta correction"],
    [/^Not enough cases after your correction$/, "Pas assez de cas après ta correction"],
    [/^(\S+) without the rule, (\S+) with it, on (\S+) past breakdowns\.$/, "$1 sans la règle, $2 avec, sur $3 pannes passées."],
    [/^· in the van of (.+)$/, "· dans le camion de $1"],
    [
      /^Source: (.+), past breakdowns of this machine and this brand$/,
      "Source : $1, pannes passées de cette machine et de cette marque",
    ],

    // ---------- lib/mocks/decisions.ts ----------
    [/^Drain pumps fitted, from (.+) to (.+)$/, "Pompes de vidange posées, du $1 au $2"],
    [/^Last visit, (.+): customer absent$/, "Dernière visite, le $1 : client absent"],
    [
      /^of breakdowns: the part fitted was among the 3 likely parts\. It was (\S+) before the lesson PROME found on its own\.$/,
      "des pannes : la pièce posée était dans les 3 pièces probables. C'était $1 avant la leçon que PROME a trouvée seul.",
    ],
    [
      /^(\S+) Paris breakdowns: lesson learned on year 1, checked on year 2 \(GET \/api\/apprentissage\)$/,
      "$1 pannes de Paris : leçon apprise sur l'année 1, vérifiée sur l'année 2 (GET /api/apprentissage)",
    ],
    [/^(\S+) in (\S+) vans$/, "$1 dans $2 camions"],
    [/^(\S+) times$/, "$1 fois"],
  ],
};
