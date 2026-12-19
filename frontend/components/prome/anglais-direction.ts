// English for the engine sentences shown on the Management and Night log screens.
// The engine answers in French (GET /api/pertes, /api/apprentissage, /api/decisions/direction).
// Whole sentences are matched as they are; anything unknown goes through `en()`,
// and a sentence nobody knows stays in French. A figure is never changed.

import { en } from "./anglais";
import { noter } from "./langue-memoire";

const PHRASES: Record<string, string> = {
  // Lessons (GET /api/apprentissage).
  "Regarder aussi les pannes des autres marques.": "Also look at the breakdowns of other brands.",
  "Renvoyer le technicien qui a déjà vu la machine.":
    "Send back the technician who already saw the machine.",
  "Envoyer celui qui réussit le mieux sur ce type d'appareil.":
    "Send the one who does best on this type of machine.",
  "Le groupe des seniors et confirmés règle plus de pannes à la première visite que le groupe des juniors.":
    "Senior and experienced technicians fix more breakdowns on the first visit than juniors.",
  "Une panne en entraîne une autre chez le même client sous 30 jours.":
    "One breakdown leads to another at the same customer within 30 days.",
  "Une machine à trois pannes dans l'année retombe plus souvent en panne.":
    "A machine with three breakdowns in a year breaks down again more often.",
  "14 idées comparées sur la première année, une gardée : regarder aussi les pannes des autres marques. Vérifiée sur la deuxième année : 57 % puis 71 %. Les trois derniers mois seuls passent aussi la barre : 10,3 points.":
    "14 ideas compared on year one, one kept: also look at the breakdowns of other brands. Checked on year two: 57% then 71%. The last three months alone also clear the bar: 10.3 points.",
  "Écart de 1,3 point pour une barre à 6,2 points : sous la barre, mais les 5 points annoncés restent possibles. Il faut plus de cas.":
    "Gap of 1.3 points against a bar of 6.2 points: under the bar, but the 5 points claimed remain possible. More cases are needed.",
  "Aucun écart sur l'année. Les 5 points annoncés sont exclus. Il y a 3 points sur les trois derniers mois, période trop courte pour conclure seule.":
    "No gap over the year. The 5 points claimed are ruled out. There are 3 points over the last three months, too short a period to conclude alone.",
  "Écart de 6,4 points pour une barre à 4,4 points. Les trois derniers mois seuls passent aussi la barre : 7,1 points.":
    "Gap of 6.4 points against a bar of 4.4 points. The last three months alone also clear the bar: 7.1 points.",
  "1 point d'écart sur l'année, zéro sur les trois derniers mois. Les 5 points annoncés sont exclus.":
    "1 point of gap over the year, zero over the last three months. The 5 points claimed are ruled out.",
  "Écart de 4,2 points pour une barre à 5,7 points : sous la barre, mais les 5 points annoncés restent possibles. Il faut plus de cas.":
    "Gap of 4.2 points against a bar of 5.7 points: under the bar, but the 5 points claimed remain possible. More cases are needed.",
  "Pannes dont la pièce était dans les 3 pièces probables, sur le même type d'appareil : la liste sans cette information, puis avec.":
    "Breakdowns whose part was among the 3 likely parts, on the same type of machine: the list without this information, then with it.",
  "Pannes réglées à la première visite, sur des machines déjà vues : le même technicien contre un autre, à type d'appareil et niveau égaux.":
    "Breakdowns fixed on the first visit, on machines already seen: the same technician against another, at equal machine type and level.",
  "Pannes réglées à la première visite : la meilleure moitié de l'année 1 contre l'autre moitié, à type d'appareil et niveau égaux, 15 pannes au moins chacun.":
    "Breakdowns fixed on the first visit: the best half of year 1 against the other half, at equal machine type and level, 15 breakdowns at least each.",
  "Toutes les pannes réglées à la première visite : un groupe contre l'autre, à type d'appareil égal.":
    "All breakdowns fixed on the first visit: one group against the other, at equal machine type.",
  "Une autre machine du client en panne dans les 30 jours, contre les mêmes jours chez le même client un an plus tôt.":
    "Another machine of the customer breaking down within 30 days, against the same days at the same customer a year earlier.",
  "Machines en panne au moins une fois pendant la période : trois pannes ou plus dans les 12 mois d'avant, contre moins de trois, à type et âge égaux.":
    "Machines that broke down at least once in the period: three breakdowns or more in the 12 months before, against fewer than three, at equal type and age.",
  "Une partie du gain vient de la liste de base, faible quand elle a peu de cas sur une marque.":
    "Part of the gain comes from the base list, which is weak when it has few cases for a brand.",
  "6,8 points d'écart sur les pannes qui reviennent, 6,3 sur les autres : l'effet du niveau est général, pas propre aux pannes qui reviennent.":
    "6.8 points of gap on repeated breakdowns, 6.3 on the others: the level effect is general, not specific to repeated breakdowns.",
  "14 idées comparées sur la première année, une retenue. Regarder aussi les pannes des autres marques. Vérifiée sur la deuxième année.":
    "14 ideas compared on year one, one kept. Also look at the breakdowns of other brands. Checked on year two.",
  // Losses (GET /api/pertes).
  "Ce sont des pertes constatées, aux tarifs de Brévane. Ce n'est pas ce que Prome rapporte, et ce n'est pas une part du million demandé : le million est un résultat, ce total est une valeur au tarif.":
    "These are losses found, at Brévane's rates. It is not what Prome brings in, and not a share of the million asked for: the million is a result, this total is a value at list price.",
  "Déplacements de retour": "Return visit travel",
  "Main-d'œuvre des retours sous contrat": "Labour on return visits under contract",
  "Travail fait, jamais facturé": "Work done, never invoiced",
  "Contrats échus, jamais renouvelés": "Expired contracts, never renewed",
  retours: "return visits",
  visites: "visits",
  contrats: "contracts",
  "Chaque retour terminé vaut un déplacement : 79 € à Paris, 69 € à Lyon. Le contrat dit qu'il n'est jamais facturé.":
    "Each closed return visit is worth one trip: €79 in Paris, €69 in Lyon. The contract says it is never invoiced.",
  "Aucune facture ne peut récupérer cet argent : il faut éviter le retour, et tous les retours ne s'évitent pas. C'est une valeur au tarif, pas une marge.":
    "No invoice can recover this money: the return visit must be avoided, and not every one can be. It is a value at list price, not a margin.",
  "Dès l'appel, Prome propose les pièces probables et un technicien qui peut les avoir à bord, pour réparer dès la première visite.":
    "From the call, Prome suggests the likely parts and a technician who can have them on board, to fix it on the first visit.",
  "Le temps passé sur place, par demi-heure entamée et une heure au moins : 92 € de l'heure à Paris, 86 € à Lyon. Sous contrat, il n'est pas facturé au retour.":
    "Time on site, per half hour started and one hour at least: €92 an hour in Paris, €86 in Lyon. Under contract, it is not invoiced on a return visit.",
  "Pour Confort et Premium, ce temps est compris dans le prix du contrat : c'est du temps donné, pas une facture oubliée. 132 bons de Lyon sans numéro de machine sont lus avec le contrat du client. C'est une valeur au tarif, pas une marge.":
    "For Confort and Premium, this time is included in the contract price: it is time given, not a forgotten invoice. 132 Lyon job sheets with no machine number are read with the customer's contract. It is a value at list price, not a margin.",
  "Prome signale une panne qui revient et demande d'en chercher la cause, avant d'envoyer le technicien.":
    "Prome flags a repeated breakdown and asks to look for its cause before sending the technician.",
  "Les visites que les conditions permettent de facturer, sans aucune facture, et dont le délai de six semaines est passé.":
    "Visits the terms allow to invoice, with no invoice at all, and whose six-week deadline has passed.",
  "Un chiffre d'affaires perdu n'est pas une marge. À Lyon, 1 719 factures sans numéro de bon sont rapprochées par client, montant et date, dont 13 par la date seule : une erreur reste possible. Un bon papier jamais rendu n'apparaît pas ici.":
    "Lost revenue is not a margin. In Lyon, 1,719 invoices with no job sheet number are matched by customer, amount and date, 13 of them by date alone: an error remains possible. A paper job sheet never handed in does not appear here.",
  "Prome liste les visites encore facturables, avec leur date limite. Une personne vérifie et facture. Préparer la facture : prévu.":
    "Prome lists the visits that can still be invoiced, with their deadline. A person checks and invoices. Preparing the invoice: planned.",
  "Le prix de chaque contrat, pour les jours passés sans contrat dans l'année, moins ce que ces clients doivent en plus depuis qu'ils sont hors contrat.":
    "The price of each contract, for the days spent without a contract in the year, minus what these customers owe extra since leaving their contract.",
  "Rien ne prouve que ces clients auraient signé de nouveau. Les visites préventives que Brévane ne fait plus chez eux ont un coût, qui n'est pas retiré ici : la vraie perte est plus petite. Ce n'est pas une marge.":
    "Nothing proves these customers would have signed again. The preventive visits Brévane no longer makes there have a cost, not removed here: the real loss is smaller. It is not a margin.",
  "Quand un de ces clients appelle, Prome le montre à la personne au téléphone, avec la formule et l'ancien prix. Elle décide de le proposer. Préparer la proposition : prévu.":
    "When one of these customers calls, Prome shows it to the person on the phone, with the plan and the old price. They decide whether to offer it. Preparing the offer: planned.",
  "Visites à facturer avant la date limite": "Visits to invoice before the deadline",
  "Une partie partira dans la facturation normale du mois. Passé la date limite, la règle de clôture dit que la visite n'est plus jamais facturée.":
    "Some will go out with the normal monthly invoicing. After the deadline, the closing rule says the visit is never invoiced.",
  "Clients au contrat échu qui appellent encore": "Customers with an expired contract who still call",
  "Le montant est l'ancien prix annuel, pas un gain. Le client peut refuser.":
    "The amount is the old yearly price, not a gain. The customer can say no.",
  "Contrats qui s'arrêtent sous 90 jours si personne ne signe": "Contracts ending within 90 days if nobody signs",
  "Les conditions demandent d'envoyer la proposition un mois avant la fin. Cette date est parfois déjà passée.":
    "The terms ask to send the offer one month before the end. That date has sometimes already passed.",
  "La même règle, essayée sur 35 002 vraies factures de visites en 24 mois, retrouve le montant exact dans 97,5 % des cas. Lyon est plus bas : des clients sous contrat y sont parfois facturés au tarif plein.":
    "The same rule, tried on 35,002 real visit invoices over 24 months, finds the exact amount in 97.5% of cases. Lyon is lower: some customers under contract are sometimes invoiced at full price there.",
  // What the estimate does not prove (decision of GET /api/decisions/direction).
  "Simulation sur le passé : les pièces sont choisies sur l'année 1 et mesurées sur l'année 2. Rien de l'année 2 ne sert au choix.":
    "Simulation on past data: the parts are chosen on year 1 and measured on year 2. Nothing from year 2 is used for the choice.",
  "Un retour évité est un dépannage de l'année 2 qui s'est fini en « pièce à commander » pour une pièce de la liste, dans le camion d'un technicien qui l'aurait reçue. On ne prouve pas que la visite suivante n'aurait pas eu lieu pour une autre raison.":
    "A return visit avoided is a year 2 call-out closed as “part to order” for a listed part, in the van of a technician who would have received it. We do not prove the next visit would not have happened for another reason.",
  "Paris seulement (site de Gennevilliers), techniciens encore en poste. Lyon n'est pas calculé.":
    "Paris only (Gennevilliers site), technicians still in post. Lyon is not calculated.",
  "Le taux de présence en camion est mesuré sur l'année 2 pour les pièces déjà prévues aux kits. Il suppose que les pièces ajoutées se comportent comme elles.":
    "The on-board rate is measured on year 2 for parts already in the kits. It assumes the added parts behave the same way.",
  "Il faut aussi remplacer les pièces utilisées : environ le même montant d'achat dans l'année.":
    "Used parts must also be replaced: about the same purchase amount within the year.",
  "Le temps gagné ne devient de l'argent que s'il sert à faire plus de visites.":
    "Time saved only becomes money if it is used to make more visits.",
  "Une même liste vaut pour tous les techniciens d'un métier : on ne prétend pas donner la bonne pièce à chaque technicien.":
    "One list applies to all technicians of a trade: we do not claim to give each technician the right part.",
  // Ideas tried by the night search.
  "Le modèle exact de la machine": "The exact model of the machine",
  "La tranche d'âge de la machine": "The age band of the machine",
  "La saison": "The season",
  "La dernière pièce remplacée sur la machine": "The last part replaced on the machine",
  "Le type de client": "The type of customer",
  "Le contrat de maintenance": "The maintenance contract",
  "La priorité notée à l'appel": "The priority noted on the call",
  "Le gaz de la machine": "The gas of the machine",
  "L'emplacement de la machine": "The location of the machine",
  "Une panne récente sur la machine": "A recent breakdown on the machine",
  "Les mots de trois lettres du client": "The customer's three-letter words",
  "Les pièces posées aux visites de retour": "The parts fitted on return visits",
  "Les pannes de l'autre site, Lyon": "The breakdowns of the other site, Lyon",
  "Les pannes des autres marques": "The breakdowns of other brands",
};

/** One engine sentence of the Management or Night log screen, in English. */
export function enD(texte: string | null | undefined): string {
  if (!texte) return "";
  const cle = texte.replace(/[\u202f\u00a0]/g, " ").trim();
  const phrase = PHRASES[cle];
  return phrase === undefined ? en(texte) : noter(phrase, texte);
}
