import type { Lexique } from "./types";

// French wording of the Management screen (DirectionPanneaux, DirectionDonnees,
// DirectionIndicateurs, Pertes, Avancement, app/(clair)/direction), plus the
// inverse of the English tables of depuis-api.ts (DIRECTION) and anglais-direction.ts.

/** Escapes a text so it can sit inside a regular expression. */
function esc(texte: string): string {
  return texte.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** A source text, alone (Chiffre shows it in its own node) and behind "Source: " (title on hover). */
function source(motif: string, fr: string): [RegExp, string][] {
  return [
    [new RegExp(`^Source: ${motif}$`), `Source : ${fr}`],
    [new RegExp(`^${motif}$`), fr],
  ];
}

const MOTEUR_EN = "engine (?:response|answer) \\(GET /api/decisions/direction\\)";
const MOTEUR_FR = "réponse du moteur (GET /api/decisions/direction)";
const APP_EN = "calculated by the app on (.+?) \\(GET /api/apprentissage\\)";
const PERTES_EN = "Brévane's files, from (.+?) to (.+?) \\(GET /api/pertes\\)";
const NB = "([\\d,.]+)";

/** The four leaks, English then French, for the bar's title and aria-label. */
const FUITES: [string, string][] = [
  ["Return visit travel", "Déplacements de retour"],
  ["Labour on return visits under contract", "Main-d'œuvre des retours sous contrat"],
  ["Work done, never invoiced", "Travail fait, jamais facturé"],
  ["Expired contracts, never renewed", "Contrats échus, jamais renouvelés"],
];

/** "2 kept · 1 rejected · 1 without enough cases", every mix of singular and plural. */
function verdicts(): [RegExp, string][] {
  const parts: [string, string, string][] = [
    ["kept", "gardée", "gardées"],
    ["rejected", "rejetée", "rejetées"],
    ["without enough cases", "sans assez de cas", "sans assez de cas"],
  ];
  const sortie: [RegExp, string][] = [];
  for (let masque = 1; masque < 8; masque++) {
    const choisis = parts.filter((_, i) => masque & (1 << i));
    // Singular first: "(1)" must win over the plural pattern, which also reads "1".
    for (let pluriel = 0; pluriel < 1 << choisis.length; pluriel++) {
      const motif = choisis
        .map((p, i) => (pluriel & (1 << i) ? `${NB} ${esc(p[0])}` : `(1) ${esc(p[0])}`))
        .join(" · ");
      const fr = choisis.map((p, i) => `$${i + 1} ${pluriel & (1 << i) ? p[2] : p[1]}`).join(" · ");
      sortie.push([new RegExp(`^${motif}$`), fr]);
    }
  }
  return sortie;
}

export const DIRECTION_FR: Lexique = {
  exact: {
    // Page and screen header (app/(clair)/direction/page.tsx, DirectionDonnees.ts).
    "PROME · Logistics and management": "PROME · Logistique et direction",
    Management: "Direction",
    "Logistics and management · one single decision": "Logistique et direction · une seule décision",
    "Decision: engine response copied on 19 Dec 2026, the screen does not call it live yet. Losses and learning: calculated live by the engine.":
      "Décision : réponse du moteur copiée le 19/12/2026, l'écran ne l'appelle pas encore en direct. Pertes et apprentissage : calculés en direct par le moteur.",
    Measured: "Mesuré",
    Calculated: "Calculé",
    Estimated: "Estimé",
    "of the parts asked for were on board the van.": "des pièces demandées étaient à bord du camion.",

    // DirectionPanneaux.
    "The decision": "La décision",
    "The facts": "Le constat",
    Why: "Pourquoi",
    steps: "étapes",
    "Where the money goes": "Où part l'argent",
    "What PROME learned": "Ce qu'il a appris",
    "Calculated live by the engine": "Calculé en direct par le moteur",
    "What it reread, tried and kept on its own, and its learning curve.":
      "Ce qu'il a relu, essayé et gardé seul, et sa courbe d'apprentissage.",
    Collapse: "Réduire",
    Expand: "Agrandir",
    "PROME is reading one year of invoices.": "PROME relit une année de factures.",
    "The engine did not answer. Expand the panel to run the calculation again.":
      "Le moteur n'a pas répondu. Agrandis le panneau pour relancer le calcul.",
    "· losses found, not what PROME brings in": "· pertes constatées, pas ce que PROME rapporte",

    // DirectionIndicateurs.
    "What the estimate does not prove": "Ce que l'estimation ne prouve pas",

    // Pertes.
    "The money that slips away": "L'argent qui s'échappe",
    "PROME is reading the invoices": "PROME relit les factures",
    "One year of visits, in Paris and Lyon.": "Une année de visites, à Paris et à Lyon.",
    "The engine did not answer. Run the calculation again.": "Le moteur n'a pas répondu. Relance le calcul.",
    "slips away in one year, at Brévane's rates.": "s'échappent en un an, aux tarifs de Brévane.",
    "has one cause: going back to the customer.": "ont une seule cause : revenir chez le client.",
    "Return visits": "Retours",
    "Other leaks. Hover a leak to read it.": "Autres fuites. Survole une fuite pour la lire.",
    "Today:": "Aujourd'hui :",
    "Planned:": "Prévu :",
    "Source:": "Source :",
    The: "Les",
    "largest amounts, out of": "plus gros montants, sur",
    "What to do on Monday": "Quoi faire lundi",
    "PROME draws up the lists. A person checks, then sends.":
      "PROME dresse les listes. Une personne vérifie, puis envoie.",

    // Avancement.
    "What PROME did": "Ce que PROME a fait",
    "PROME is running its exams again": "PROME refait ses examens",
    "It rereads two years of visits. A few seconds on the first run.":
      "Il relit deux ans de visites. Quelques secondes au premier passage.",
    "Found by PROME, on its own": "Trouvée par PROME, seul",
    "Trade idea, put to the test": "Idée du métier, mise à l'épreuve",
    "Drawn from a human correction": "Tirée d'une correction humaine",
    "Lesson kept ·": "Gardée ·",
    without: "sans",
    "without,": "sans,",
    with: "avec",
    ", on": ", sur",
    "cases.": "cas.",
    "No measure": "Pas de mesure",
    "Hide details": "Masquer le détail",
    "See details": "Voir le détail",
    Without: "Sans",
    With: "Avec",
    "Bar to clear:": "Barre à passer :",
    "The last three months alone": "Les trois derniers mois seuls",
    "They also clear the bar.": "Ils passent aussi la barre.",
    "No gap left over this period.": "Plus d'écart sur cette période.",
    "Too short a period to conclude.": "Période trop courte pour conclure.",
    "What is compared": "Ce qui est comparé",
    "What it does not prove": "Ce que ça ne prouve pas",
    Origin: "Origine",
    Reread: "Relu",
    Tried: "Essayé",
    Examined: "Examiné",
    "visits reread by the engine.": "visites relues par le moteur.",
    "ideas tried on its own.": "idées essayées seul.",
    "none kept": "aucune retenue",
    "rules put to the exam.": "règles passées à l'examen.",
    "rule put to the exam.": "règle passée à l'examen.",
    "Learning curve": "Courbe d'apprentissage",
    "Breakdowns whose fitted part was among the 3 likely parts, by quarter":
      "Pannes dont la pièce posée était dans les 3 pièces probables, par trimestre",
    "What PROME keeps": "Ce qu'il a gardé",
    "Open the night log": "Ouvrir le journal de nuit",

    // Inverse of DIRECTION (components/prome/depuis-api.ts).
    "Paris visits": "Visites de Paris",
    "Van stock": "Stock des camions",
    "Part prices": "Prix des pièces",
    "When the part is missing from the van, the technician leaves to order it and comes back. Of 3,996 parts requested over the year, only 25% were on board.":
      "Quand la pièce manque dans le camion, le technicien repart la commander et revient. Pour 3996 pièces demandées sur l'année, seules 25 % étaient à bord.",
    "Requested parts actually on board": "Pièces demandées vraiment à bord",
    "1,004 out of 3,996": "1004 sur 3996",
    "Kit parts actually on board": "Pièces prévues au kit vraiment à bord",
    "1,004 out of 1,184": "1004 sur 1184",
    "Parts to add": "Pièces à ajouter",
    "484 in 44 vans": "484 dans 44 camions",
    "Replacements in the year": "Remplacements dans l'année",
    "about €10,662 of purchases": "environ 10 662 € d'achat",
    "Buy about €10,000 of parts for the Paris vans, and avoid about 300 return visits per year.":
      "Acheter environ 10 000 € de pièces pour les camions de Paris, et éviter environ 300 retours par an.",
    "Trial on 10 vans for 4 weeks, compared with the other 34: we count call-outs closed as “part to order”.":
      "Essai sur 10 camions pendant 4 semaines, comparés aux 34 autres : on compte les dépannages finis en « pièce à commander ».",
    "List chosen on year 1, effect measured on year 2.": "Liste choisie sur l'année 1, effet mesuré sur l'année 2.",
    "return visits avoided per year.": "retours évités par an.",

    // Inverse of PHRASES (components/prome/anglais-direction.ts): lessons.
    "Also look at the breakdowns of other brands.": "Regarder aussi les pannes des autres marques.",
    "Send back the technician who already saw the machine.": "Renvoyer le technicien qui a déjà vu la machine.",
    "Send the one who does best on this type of machine.":
      "Envoyer celui qui réussit le mieux sur ce type d'appareil.",
    "Senior and experienced technicians fix more breakdowns on the first visit than juniors.":
      "Le groupe des seniors et confirmés règle plus de pannes à la première visite que le groupe des juniors.",
    "One breakdown leads to another at the same customer within 30 days.":
      "Une panne en entraîne une autre chez le même client sous 30 jours.",
    "A machine with three breakdowns in a year breaks down again more often.":
      "Une machine à trois pannes dans l'année retombe plus souvent en panne.",
    "14 ideas compared on year one, one kept: also look at the breakdowns of other brands. Checked on year two: 57% then 71%. The last three months alone also clear the bar: 10.3 points.":
      "14 idées comparées sur la première année, une gardée : regarder aussi les pannes des autres marques. Vérifiée sur la deuxième année : 57 % puis 71 %. Les trois derniers mois seuls passent aussi la barre : 10,3 points.",
    "Gap of 1.3 points against a bar of 6.2 points: under the bar, but the 5 points claimed remain possible. More cases are needed.":
      "Écart de 1,3 point pour une barre à 6,2 points : sous la barre, mais les 5 points annoncés restent possibles. Il faut plus de cas.",
    "No gap over the year. The 5 points claimed are ruled out. There are 3 points over the last three months, too short a period to conclude alone.":
      "Aucun écart sur l'année. Les 5 points annoncés sont exclus. Il y a 3 points sur les trois derniers mois, période trop courte pour conclure seule.",
    "Gap of 6.4 points against a bar of 4.4 points. The last three months alone also clear the bar: 7.1 points.":
      "Écart de 6,4 points pour une barre à 4,4 points. Les trois derniers mois seuls passent aussi la barre : 7,1 points.",
    "1 point of gap over the year, zero over the last three months. The 5 points claimed are ruled out.":
      "1 point d'écart sur l'année, zéro sur les trois derniers mois. Les 5 points annoncés sont exclus.",
    "Gap of 4.2 points against a bar of 5.7 points: under the bar, but the 5 points claimed remain possible. More cases are needed.":
      "Écart de 4,2 points pour une barre à 5,7 points : sous la barre, mais les 5 points annoncés restent possibles. Il faut plus de cas.",
    "Breakdowns whose part was among the 3 likely parts, on the same type of machine: the list without this information, then with it.":
      "Pannes dont la pièce était dans les 3 pièces probables, sur le même type d'appareil : la liste sans cette information, puis avec.",
    "Breakdowns fixed on the first visit, on machines already seen: the same technician against another, at equal machine type and level.":
      "Pannes réglées à la première visite, sur des machines déjà vues : le même technicien contre un autre, à type d'appareil et niveau égaux.",
    "Breakdowns fixed on the first visit: the best half of year 1 against the other half, at equal machine type and level, 15 breakdowns at least each.":
      "Pannes réglées à la première visite : la meilleure moitié de l'année 1 contre l'autre moitié, à type d'appareil et niveau égaux, 15 pannes au moins chacun.",
    "All breakdowns fixed on the first visit: one group against the other, at equal machine type.":
      "Toutes les pannes réglées à la première visite : un groupe contre l'autre, à type d'appareil égal.",
    "Another machine of the customer breaking down within 30 days, against the same days at the same customer a year earlier.":
      "Une autre machine du client en panne dans les 30 jours, contre les mêmes jours chez le même client un an plus tôt.",
    "Machines that broke down at least once in the period: three breakdowns or more in the 12 months before, against fewer than three, at equal type and age.":
      "Machines en panne au moins une fois pendant la période : trois pannes ou plus dans les 12 mois d'avant, contre moins de trois, à type et âge égaux.",
    "Part of the gain comes from the base list, which is weak when it has few cases for a brand.":
      "Une partie du gain vient de la liste de base, faible quand elle a peu de cas sur une marque.",
    "6.8 points of gap on repeated breakdowns, 6.3 on the others: the level effect is general, not specific to repeated breakdowns.":
      "6,8 points d'écart sur les pannes qui reviennent, 6,3 sur les autres : l'effet du niveau est général, pas propre aux pannes qui reviennent.",
    "14 ideas compared on year one, one kept. Also look at the breakdowns of other brands. Checked on year two.":
      "14 idées comparées sur la première année, une retenue. Regarder aussi les pannes des autres marques. Vérifiée sur la deuxième année.",

    // Inverse of PHRASES: losses (GET /api/pertes).
    "These are losses found, at Brévane's rates. It is not what Prome brings in, and not a share of the million asked for: the million is a result, this total is a value at list price.":
      "Ce sont des pertes constatées, aux tarifs de Brévane. Ce n'est pas ce que Prome rapporte, et ce n'est pas une part du million demandé : le million est un résultat, ce total est une valeur au tarif.",
    "Return visit travel": "Déplacements de retour",
    "Labour on return visits under contract": "Main-d'œuvre des retours sous contrat",
    "Work done, never invoiced": "Travail fait, jamais facturé",
    "Expired contracts, never renewed": "Contrats échus, jamais renouvelés",
    "return visits": "retours",
    visits: "visites",
    contracts: "contrats",
    "Each closed return visit is worth one trip: €79 in Paris, €69 in Lyon. The contract says it is never invoiced.":
      "Chaque retour terminé vaut un déplacement : 79 € à Paris, 69 € à Lyon. Le contrat dit qu'il n'est jamais facturé.",
    "No invoice can recover this money: the return visit must be avoided, and not every one can be. It is a value at list price, not a margin.":
      "Aucune facture ne peut récupérer cet argent : il faut éviter le retour, et tous les retours ne s'évitent pas. C'est une valeur au tarif, pas une marge.",
    "From the call, Prome suggests the likely parts and a technician who can have them on board, to fix it on the first visit.":
      "Dès l'appel, Prome propose les pièces probables et un technicien qui peut les avoir à bord, pour réparer dès la première visite.",
    "Time on site, per half hour started and one hour at least: €92 an hour in Paris, €86 in Lyon. Under contract, it is not invoiced on a return visit.":
      "Le temps passé sur place, par demi-heure entamée et une heure au moins : 92 € de l'heure à Paris, 86 € à Lyon. Sous contrat, il n'est pas facturé au retour.",
    "For Confort and Premium, this time is included in the contract price: it is time given, not a forgotten invoice. 132 Lyon job sheets with no machine number are read with the customer's contract. It is a value at list price, not a margin.":
      "Pour Confort et Premium, ce temps est compris dans le prix du contrat : c'est du temps donné, pas une facture oubliée. 132 bons de Lyon sans numéro de machine sont lus avec le contrat du client. C'est une valeur au tarif, pas une marge.",
    "Prome flags a repeated breakdown and asks to look for its cause before sending the technician.":
      "Prome signale une panne qui revient et demande d'en chercher la cause, avant d'envoyer le technicien.",
    "Visits the terms allow to invoice, with no invoice at all, and whose six-week deadline has passed.":
      "Les visites que les conditions permettent de facturer, sans aucune facture, et dont le délai de six semaines est passé.",
    "Lost revenue is not a margin. In Lyon, 1,719 invoices with no job sheet number are matched by customer, amount and date, 13 of them by date alone: an error remains possible. A paper job sheet never handed in does not appear here.":
      "Un chiffre d'affaires perdu n'est pas une marge. À Lyon, 1 719 factures sans numéro de bon sont rapprochées par client, montant et date, dont 13 par la date seule : une erreur reste possible. Un bon papier jamais rendu n'apparaît pas ici.",
    "Prome lists the visits that can still be invoiced, with their deadline. A person checks and invoices. Preparing the invoice: planned.":
      "Prome liste les visites encore facturables, avec leur date limite. Une personne vérifie et facture. Préparer la facture : prévu.",
    "The price of each contract, for the days spent without a contract in the year, minus what these customers owe extra since leaving their contract.":
      "Le prix de chaque contrat, pour les jours passés sans contrat dans l'année, moins ce que ces clients doivent en plus depuis qu'ils sont hors contrat.",
    "Nothing proves these customers would have signed again. The preventive visits Brévane no longer makes there have a cost, not removed here: the real loss is smaller. It is not a margin.":
      "Rien ne prouve que ces clients auraient signé de nouveau. Les visites préventives que Brévane ne fait plus chez eux ont un coût, qui n'est pas retiré ici : la vraie perte est plus petite. Ce n'est pas une marge.",
    "When one of these customers calls, Prome shows it to the person on the phone, with the plan and the old price. They decide whether to offer it. Preparing the offer: planned.":
      "Quand un de ces clients appelle, Prome le montre à la personne au téléphone, avec la formule et l'ancien prix. Elle décide de le proposer. Préparer la proposition : prévu.",
    "Visits to invoice before the deadline": "Visites à facturer avant la date limite",
    "Some will go out with the normal monthly invoicing. After the deadline, the closing rule says the visit is never invoiced.":
      "Une partie partira dans la facturation normale du mois. Passé la date limite, la règle de clôture dit que la visite n'est plus jamais facturée.",
    "Customers with an expired contract who still call": "Clients au contrat échu qui appellent encore",
    "The amount is the old yearly price, not a gain. The customer can say no.":
      "Le montant est l'ancien prix annuel, pas un gain. Le client peut refuser.",
    "Contracts ending within 90 days if nobody signs": "Contrats qui s'arrêtent sous 90 jours si personne ne signe",
    "The terms ask to send the offer one month before the end. That date has sometimes already passed.":
      "Les conditions demandent d'envoyer la proposition un mois avant la fin. Cette date est parfois déjà passée.",
    "The same rule, tried on 35,002 real visit invoices over 24 months, finds the exact amount in 97.5% of cases. Lyon is lower: some customers under contract are sometimes invoiced at full price there.":
      "La même règle, essayée sur 35 002 vraies factures de visites en 24 mois, retrouve le montant exact dans 97,5 % des cas. Lyon est plus bas : des clients sous contrat y sont parfois facturés au tarif plein.",

    // Inverse of PHRASES: what the estimate does not prove.
    "Simulation on past data: the parts are chosen on year 1 and measured on year 2. Nothing from year 2 is used for the choice.":
      "Simulation sur le passé : les pièces sont choisies sur l'année 1 et mesurées sur l'année 2. Rien de l'année 2 ne sert au choix.",
    "A return visit avoided is a year 2 call-out closed as “part to order” for a listed part, in the van of a technician who would have received it. We do not prove the next visit would not have happened for another reason.":
      "Un retour évité est un dépannage de l'année 2 qui s'est fini en « pièce à commander » pour une pièce de la liste, dans le camion d'un technicien qui l'aurait reçue. On ne prouve pas que la visite suivante n'aurait pas eu lieu pour une autre raison.",
    "Paris only (Gennevilliers site), technicians still in post. Lyon is not calculated.":
      "Paris seulement (site de Gennevilliers), techniciens encore en poste. Lyon n'est pas calculé.",
    "The on-board rate is measured on year 2 for parts already in the kits. It assumes the added parts behave the same way.":
      "Le taux de présence en camion est mesuré sur l'année 2 pour les pièces déjà prévues aux kits. Il suppose que les pièces ajoutées se comportent comme elles.",
    "Used parts must also be replaced: about the same purchase amount within the year.":
      "Il faut aussi remplacer les pièces utilisées : environ le même montant d'achat dans l'année.",
    "Time saved only becomes money if it is used to make more visits.":
      "Le temps gagné ne devient de l'argent que s'il sert à faire plus de visites.",
    "One list applies to all technicians of a trade: we do not claim to give each technician the right part.":
      "Une même liste vaut pour tous les techniciens d'un métier : on ne prétend pas donner la bonne pièce à chaque technicien.",

    // Inverse of PHRASES: ideas tried by the night search.
    "The exact model of the machine": "Le modèle exact de la machine",
    "The age band of the machine": "La tranche d'âge de la machine",
    "The season": "La saison",
    "The last part replaced on the machine": "La dernière pièce remplacée sur la machine",
    "The type of customer": "Le type de client",
    "The maintenance contract": "Le contrat de maintenance",
    "The priority noted on the call": "La priorité notée à l'appel",
    "The gas of the machine": "Le gaz de la machine",
    "The location of the machine": "L'emplacement de la machine",
    "A recent breakdown on the machine": "Une panne récente sur la machine",
    "The customer's three-letter words": "Les mots de trois lettres du client",
    "The parts fitted on return visits": "Les pièces posées aux visites de retour",
    "The breakdowns of the other site, Lyon": "Les pannes de l'autre site, Lyon",
    "The breakdowns of other brands": "Les pannes des autres marques",
  },
  motifs: [
    // Sources shown on hover (title) and in the Chiffre popover.
    ...source(
      `${NB} out of ${NB}, year from (.+?) to (.+?), ${MOTEUR_EN}`,
      `$1 sur $2, année du $3 au $4, ${MOTEUR_FR}`,
    ),
    ...source(
      `${NB} different part numbers, list chosen on year 1, cap of (€[\\d,.]+), ${MOTEUR_EN}`,
      `$1 références différentes, liste choisie sur l'année 1, plafond de $2, ${MOTEUR_FR}`,
    ),
    ...source(
      `${NB} different references, list chosen on year 1, ${MOTEUR_EN}`,
      `$1 références différentes, liste choisie sur l'année 1, ${MOTEUR_FR}`,
    ),
    ...source(
      `cap of (€[\\d,.]+), prices from catalogue_pieces\\.csv, ${MOTEUR_EN}`,
      `plafond de $1, prix de catalogue_pieces.csv, ${MOTEUR_FR}`,
    ),
    ...source(
      `${NB} Paris breakdowns: lesson learned on year 1, checked on year 2 \\(GET /api/apprentissage\\)\\. Without the lesson: (.+)`,
      "$1 pannes de Paris : leçon apprise sur l'année 1, vérifiée sur l'année 2 (GET /api/apprentissage). Sans la leçon : $2",
    ),
    ...source(
      `Simulation on past data, year from (.+?) to (.+?)\\. With no stock-out: ${NB}\\. With stock-outs: ${NB}\\. List chosen on year 1, effect measured on year 2\\.`,
      "Simulation sur le passé, année du $1 au $2. Sans aucune rupture : $3. Avec les ruptures : $4. Liste choisie sur l'année 1, effet mesuré sur l'année 2.",
    ),
    ...source(
      `Simulation on past data, year from (.+?) to (.+?)\\. With no stock-out: ${NB}\\. With stock-outs: ${NB}`,
      "Simulation sur le passé, année du $1 au $2. Sans aucune rupture : $3. Avec les ruptures : $4",
    ),
    ...source(`(.+?), measured year from (.+?) to (.+?)`, "$1, année mesurée du $2 au $3"),
    ...source(PERTES_EN, "fichiers de Brévane, du $1 au $2 (GET /api/pertes)"),
    ...source(`${NB} cases, ${APP_EN}`, "$1 cas, calculé par l'app le $2 (GET /api/apprentissage)"),
    // One point of the learning curve: "601 breakdowns, Q4 2026, …".
    ...source(`${NB} breakdowns, (Q\\d \\d{4}), ${APP_EN}`, "$1 pannes, $2, calculé par l'app le $3 (GET /api/apprentissage)"),
    ...source(
      `visits read in the two files of the dataset, without duplicates, ${APP_EN}`,
      "visites lues dans les deux fichiers du jeu de données, sans doublon, calculé par l'app le $1 (GET /api/apprentissage)",
    ),
    ...source(
      `learned on ${NB} breakdowns, compared on ${NB}, ${APP_EN}`,
      "appris sur $1 pannes, comparé sur $2, calculé par l'app le $3 (GET /api/apprentissage)",
    ),
    ...source(
      `one line per rule of the log, ${APP_EN}`,
      "une ligne par règle du journal, calculé par l'app le $1 (GET /api/apprentissage)",
    ),
    ...source(APP_EN, "calculé par l'app le $1 (GET /api/apprentissage)"),

    // The leak bar: title and aria-label of each leak.
    ...FUITES.flatMap(([en, fr]): [RegExp, string][] => [
      [
        new RegExp(`^${esc(en)}: (€[\\d,.]+)\\. Source: ${PERTES_EN}$`),
        `${fr} : $1. Source : fichiers de Brévane, du $2 au $3 (GET /api/pertes)`,
      ],
      [new RegExp(`^${esc(en)}: (€[\\d,.]+)$`), `${fr} : $1`],
    ]),
    [/^€(\d+)k$/, "$1 k€"],
    [/^(.+?) of the total comes from return visits, that is (.+)$/, "$1 du total vient des retours, soit $2"],

    // The three figures of the facts panel (DirectionDonnees.ts).
    [new RegExp(`^${NB} parts on board out of ${NB} asked for$`), "$1 pièces à bord sur $2 demandées"],
    [new RegExp(`^parts to add across ${NB} vans\\.$`), "pièces à ajouter dans $1 camions."],
    [/^(€[\d,.]+) excluding tax, under a cap of (€[\d,.]+)$/, "$1 hors taxes, sur un plafond de $2"],
    [new RegExp(`^${NB} with stock-outs, out of ${NB} at best$`), "$1 avec les ruptures de stock, sur $2 dans l'idéal"],

    // The decision card built in depuis-api.ts.
    [new RegExp(`^About ${NB}$`), "Environ $1"],
    [
      new RegExp(
        `^Decision taken on this screen: nothing is ordered yet\\. After the trial, the result is compared with the estimate, about ${NB} return visits avoided per year\\.$`,
      ),
      "Décision prise sur cet écran : rien n'est encore commandé. Après l'essai, le résultat se compare à l'estimation, environ $1 retours évités par an.",
    ],

    // Monday lists (Pertes).
    [/^Visit on (.+?), to invoice before (.+)$/, "Visite du $1, à facturer avant le $2"],
    [/^(.+?), ended on (.+?)\. Last call on (.+)$/, "$1, terminé le $2. Dernier appel le $3"],
    [/^(.+?), ends on (.+?)\. Offer before (.+)$/, "$1, s'arrête le $2. À proposer avant le $3"],

    // Lessons (Avancement).
    [/^Last three months: (.+?) without the lesson, (.+?) with it$/, "Trois derniers mois : $1 sans la leçon, $2 avec"],
    [/^(.+?) without the lesson, (.+?) with it$/, "$1 sans la leçon, $2 avec"],
    [/^(.+) with the lesson$/, "$1 avec la leçon"],
    [new RegExp(`^· on ${NB} cases$`), "· sur $1 cas"],
    [/^in (.+?) s, on (.+)$/, "en $1 s, le $2"],
    [/^1 kept for the exam$/, "1 retenue pour l'examen"],
    [new RegExp(`^${NB} kept for the exam$`), "$1 retenues pour l'examen"],
    ...verdicts(),
    [
      /^Part fitted among the 3 likely parts, from (.+?) to (.+?)\. Last quarter: (.+?) without the lessons, (.+?) with them\.$/,
      "Pièce posée parmi les 3 probables, de $1 à $2. Dernier trimestre : $3 sans les leçons, $4 avec.",
    ],
    [
      /^Part fitted among the 3 likely parts, from (.+?) to (.+?)\. Last quarter: (.+?) without the lessons\.$/,
      "Pièce posée parmi les 3 probables, de $1 à $2. Dernier trimestre : $3 sans les leçons.",
    ],
    [new RegExp(`^No rule kept out of ${NB} so far$`), "Aucune règle gardée sur $1 pour l'instant"],
    [new RegExp(`^1 rule out of ${NB} · open a rule to see why$`), "1 règle sur $1 · ouvre une règle pour voir pourquoi"],
    [
      new RegExp(`^${NB} rules out of ${NB} · open a rule to see why$`),
      "$1 règles sur $2 · ouvre une règle pour voir pourquoi",
    ],
  ],
};
