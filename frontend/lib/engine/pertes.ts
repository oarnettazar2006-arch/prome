// Where Brévane loses money, counted on its own files. Plain counting, no AI model, no result written by hand.
//
// Method
// - Period: 2025-12-01 to 2026-11-30, both sites. Prices: those of Brévane, excluding tax (billing.ts).
// - Four leaks, and no euro counted twice:
//   1 and 2 are what the contracts forbid to invoice on a return, 3 is what could have been invoiced and was not.
//   4 is the price of the ended contracts, minus what their clients owed more because they had no contract any more.
//   That surplus is taken out for every visit, invoiced or not: a visit of leak 3 never counts again in leak 4.
// - The same rule is tried on every real invoice: `controle` says how often it finds the exact amount.
import { getAllVisits, getCallDays, getClient, getContracts, getInvoices, getMachine, getPart } from "../data/index.ts";
import type { Client, Contract, Invoices, Visit } from "../data/index.ts";
import type {
  ContratARenouveler,
  ContratAReproposer,
  Fuite,
  ListeLundi,
  PertesResponse,
  VisiteAFacturer,
} from "../api/types.ts";
import { shared } from "../shared.ts";
import { DELAI_JOURS, TARIFS, addDays, contractOf, daysBetween, labour, matchInvoices, owed, partsPrice, runsOn, sameAmount } from "./billing.ts";
import type { Files } from "./billing.ts";
import { EXPORT_DAY } from "./severity.ts";

export const PERIODE = { debut: "2025-12-01", fin: "2026-11-30" };
/** « Un retour à l'équilibre, soit environ 1 M€ de résultat par an de mieux. » */
export const OBJECTIF = 1_000_000;
export const LIGNES_MAX = 20;
const RENOUVELER_JOURS = 90;

export interface LossInput {
  visits: Visit[];
  contracts: Contract[];
  invoices: Invoices;
  contractOfMachine: Files["contractOfMachine"];
  price: Files["price"];
  callDays: (clientId: string) => string[];
}

interface Line {
  visit: Visit;
  amount: number;
}
const sum = (lines: { amount: number }[]): number => lines.reduce((total, { amount }) => total + amount, 0);
const ofSite = (lines: Line[], site: Visit["site"]): Line[] => lines.filter((l) => l.visit.site === site);

/** Every count, line by line. The answer of the route only adds words. */
export function countLosses({ visits, contracts, invoices, contractOfMachine, price, callDays }: LossInput) {
  const files: Files = {
    contractById: new Map(contracts.map((c) => [c.id, c])),
    contractByClient: new Map(contracts.map((c) => [c.clientId, c])),
    contractOfMachine,
    price,
  };
  const matched = matchInvoices(visits, invoices, files);
  const invoiced = (v: Visit): number | undefined => matched.amounts.get(v.id);
  const due = (v: Visit): number => owed(v, contractOf(v, files)?.formule ?? null, files);
  const period = visits.filter((v) => v.date && v.date >= PERIODE.debut && v.date <= PERIODE.fin);

  // 1 and 2. Returns. Lyon sometimes invoices what the contract offers: that money came in, so it is not a loss.
  const returns = period.filter((v) => v.type === "revisite" && v.statut === "terminee");
  const travel: Line[] = [];
  const offered: Line[] = [];
  const paidAnyway = { travel: [] as Line[], labour: [] as Line[] };
  for (const visit of returns) {
    const { deplacement } = TARIFS[visit.site];
    const work = labour(visit);
    const parts = partsPrice(visit, files);
    const paid = invoiced(visit);
    const is = (amount: number) => paid !== undefined && sameAmount(paid, amount);
    const travelPaid = is(deplacement + work + parts) || is(deplacement + parts);
    (travelPaid ? paidAnyway.travel : travel).push({ visit, amount: deplacement });
    if (!contractOf(visit, files)) continue;
    const labourPaid = is(work + parts) || is(deplacement + work + parts);
    (labourPaid ? paidAnyway.labour : offered).push({ visit, amount: work });
  }

  // 3. Work done, something to invoice, no invoice. Lost after six weeks, still possible before.
  const open = period.filter((v) => invoiced(v) === undefined).map((visit) => ({ visit, amount: due(visit) })).filter((l) => l.amount > 0);
  const limit = (l: Line): string => addDays(l.visit.date!, DELAI_JOURS);
  const lost = open.filter((l) => limit(l) < EXPORT_DAY);
  const stillPossible = open.filter((l) => limit(l) >= EXPORT_DAY);

  // 4. Ended contracts, for the days without a contract inside the period.
  const visitsOfClient = new Map<string, Visit[]>();
  for (const v of period) if (v.clientId) visitsOfClient.set(v.clientId, [...(visitsOfClient.get(v.clientId) ?? []), v]);
  const ended = contracts
    .filter((c) => c.statut === "échu non renouvelé" && c.fin !== null && c.fin < PERIODE.fin)
    .map((contract) => {
      const firstDay = addDays(contract.fin!, 1);
      const start = firstDay > PERIODE.debut ? firstDay : PERIODE.debut;
      const after = (visitsOfClient.get(contract.clientId) ?? []).filter((v) => v.date! >= start);
      const covered = after.filter((v) => !v.machineId || contractOfMachine(v.machineId) === contract.id);
      const surplus = covered.map((visit) => ({ visit, amount: (invoiced(visit) ?? owed(visit, null, files)) - owed(visit, contract.formule, files) }));
      const days = daysBetween(start, PERIODE.fin) + 1;
      const calls = callDays(contract.clientId).filter((d) => d >= start && d <= PERIODE.fin);
      return { contract, missed: (contract.prixAnnuelHt * days) / 365, surplus, visits: after.length, calls };
    });
  const signedAgain = ended.filter(({ contract }) =>
    [...invoices.contracts].some((i) => i.clientId === contract.clientId && i.date > contract.fin!),
  );

  // The rule of the count, tried on the invoices that name their visit.
  const check = new Map(Object.keys(TARIFS).map((site) => [site, { factures: 0, justes: 0 }]));
  for (const v of visits) {
    const amount = invoices.byVisit.get(v.id);
    if (amount === undefined || !v.date) continue;
    const c = check.get(v.site)!;
    c.factures++;
    if (sameAmount(due(v), amount)) c.justes++;
  }

  return { files, matched, returns, travel, offered, paidAnyway, lost, stillPossible, ended, signedAgain, check, limit };
}
export type Losses = ReturnType<typeof countLosses>;

// ---------- words ----------

const n0 = (n: number): string => Math.round(n).toLocaleString("fr-FR");
const eur = (n: number): string => `${n0(n)} €`;
const pct = (x: number, digits = 1): string => `${(x * 100).toLocaleString("fr-FR", { maximumFractionDigits: digits })} %`;
const ratio = (a: number, b: number): number => Math.round((a / Math.max(1, b)) * 1000) / 1000;

const VISITS = ["interventions_idf.csv", "interventions_lyon.csv"];
const INVOICES = ["factures_idf_sage.csv", "factures_lyon_ebp.csv"];
const RULES = ["conditions_contrats_2026.md", "grille_tarifaire_2026.md"];
const CONTRACTS = ["contrats_maintenance.csv", "parc_equipements.csv"];

function leaks(r: Losses): Fuite[] {
  const bySite = (lines: Line[]) => [
    { nom: "Paris", montant: Math.round(sum(ofSite(lines, "Gennevilliers"))), nombre: ofSite(lines, "Gennevilliers").length },
    { nom: "Lyon", montant: Math.round(sum(ofSite(lines, "Vénissieux"))), nombre: ofSite(lines, "Vénissieux").length },
  ];
  const missed = r.ended.reduce((s, e) => s + e.missed, 0);
  const surplus = r.ended.reduce((s, e) => s + sum(e.surplus), 0);
  const readByClient = r.offered.filter(({ visit }) => visit.site === "Vénissieux" && !visit.machineId).length;
  const { Gennevilliers: paris, Vénissieux: lyon } = TARIFS;
  return [
    {
      id: "deplacements_retour",
      nom: "Déplacements de retour",
      montant: Math.round(sum(r.travel)),
      nombre: r.travel.length,
      unite: "retours",
      formule: `Chaque retour terminé vaut un déplacement : ${paris.deplacement} € à Paris, ${lyon.deplacement} € à Lyon. Le contrat dit qu'il n'est jamais facturé.`,
      source: [...VISITS, ...INVOICES, ...RULES],
      limite:
        "Aucune facture ne peut récupérer cet argent : il faut éviter le retour, et tous les retours ne s'évitent pas. C'est une valeur au tarif, pas une marge.",
      premierPas: {
        etat: "aujourdhui",
        texte: "Dès l'appel, Prome propose les pièces probables et un technicien qui peut les avoir à bord, pour réparer dès la première visite.",
      },
      details: bySite(r.travel),
    },
    {
      id: "main_oeuvre_retour",
      nom: "Main-d'œuvre des retours sous contrat",
      montant: Math.round(sum(r.offered)),
      nombre: r.offered.length,
      unite: "retours",
      formule: `Le temps passé sur place, par demi-heure entamée et une heure au moins : ${paris.heure} € de l'heure à Paris, ${lyon.heure} € à Lyon. Sous contrat, il n'est pas facturé au retour.`,
      source: [...VISITS, ...INVOICES, ...CONTRACTS, ...RULES],
      limite: `Pour Confort et Premium, ce temps est compris dans le prix du contrat : c'est du temps donné, pas une facture oubliée. ${n0(readByClient)} bons de Lyon sans numéro de machine sont lus avec le contrat du client. C'est une valeur au tarif, pas une marge.`,
      premierPas: {
        etat: "aujourdhui",
        texte: "Prome signale une panne qui revient et demande d'en chercher la cause, avant d'envoyer le technicien.",
      },
      details: [
        ...bySite(r.offered),
        { nom: "Retirée du compte : déjà facturée à Lyon malgré le contrat", montant: Math.round(sum(r.paidAnyway.labour)), nombre: r.paidAnyway.labour.length },
      ],
    },
    {
      id: "jamais_facture",
      nom: "Travail fait, jamais facturé",
      montant: Math.round(sum(r.lost)),
      nombre: r.lost.length,
      unite: "visites",
      formule: "Les visites que les conditions permettent de facturer, sans aucune facture, et dont le délai de six semaines est passé.",
      source: [...VISITS, "pieces_utilisees.csv", "catalogue_pieces.csv", ...INVOICES, ...CONTRACTS, ...RULES],
      limite: `Un chiffre d'affaires perdu n'est pas une marge. À Lyon, ${n0(r.matched.byAmount + r.matched.byFullPrice + r.matched.byDate)} factures sans numéro de bon sont rapprochées par client, montant et date, dont ${n0(r.matched.byDate)} par la date seule : une erreur reste possible. Un bon papier jamais rendu n'apparaît pas ici.`,
      premierPas: {
        etat: "aujourdhui",
        texte: "Prome liste les visites encore facturables, avec leur date limite. Une personne vérifie et facture. Préparer la facture : prévu.",
      },
      details: bySite(r.lost),
    },
    {
      id: "contrats_echus",
      nom: "Contrats échus, jamais renouvelés",
      montant: Math.round(missed - surplus),
      nombre: r.ended.length,
      unite: "contrats",
      formule: "Le prix de chaque contrat, pour les jours passés sans contrat dans l'année, moins ce que ces clients doivent en plus depuis qu'ils sont hors contrat.",
      source: [...CONTRACTS, ...VISITS, ...INVOICES, ...RULES],
      limite:
        "Rien ne prouve que ces clients auraient signé de nouveau. Les visites préventives que Brévane ne fait plus chez eux ont un coût, qui n'est pas retiré ici : la vraie perte est plus petite. Ce n'est pas une marge.",
      premierPas: {
        etat: "aujourdhui",
        texte: "Quand un de ces clients appelle, Prome le montre à la personne au téléphone, avec la formule et l'ancien prix. Elle décide de le proposer. Préparer la proposition : prévu.",
      },
      details: [
        { nom: "Valeur annuelle de ces contrats", montant: Math.round(r.ended.reduce((s, e) => s + e.contract.prixAnnuelHt, 0)), nombre: r.ended.length },
        { nom: "Manqué sur la période", montant: Math.round(missed), nombre: r.ended.length },
        { nom: "Retiré : dû en plus hors contrat", montant: -Math.round(surplus), nombre: r.ended.reduce((s, e) => s + e.surplus.length, 0) },
      ],
    },
  ];
}

// ---------- what to do on Monday ----------

type NameOf = (clientId: string) => Pick<Client, "id" | "nom" | "ville"> | null;

function list<T>(titre: string, note: string, lines: T[], amount: (line: T) => number): ListeLundi<T> {
  return {
    titre,
    nombre: lines.length,
    montant: Math.round(lines.reduce((s, l) => s + amount(l), 0)),
    note,
    // Array.sort is stable: two equal amounts stay in the order of the dates.
    lignes: [...lines].sort((a, b) => amount(b) - amount(a)).slice(0, LIGNES_MAX),
  };
}

/** One month earlier, or the last day of that month. */
function oneMonthBefore(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const last = new Date(Date.UTC(y, m - 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 2, Math.min(d, last))).toISOString().slice(0, 10);
}
/** Last day covered by a running contract: the day before the next anniversary of its last signature. */
function endOfTerm(contract: Contract): string {
  const signed = contract.dernierRenouvellement ?? contract.debut;
  return addDays(`${Number(signed.slice(0, 4)) + 1}${signed.slice(4)}`, -1);
}

function monday(r: Losses, contracts: Contract[], nameOf: NameOf): PertesResponse["aFaireLundi"] {
  const client = (id: string) => {
    const c = nameOf(id);
    return { id, nom: c?.nom ?? id, ville: c?.ville ?? null };
  };
  const byDate = [...r.stillPossible].sort((a, b) => a.visit.date!.localeCompare(b.visit.date!));
  const horizon = addDays(EXPORT_DAY, RENOUVELER_JOURS);
  return {
    visitesAFacturer: list<VisiteAFacturer>(
      "Visites à facturer avant la date limite",
      "Une partie partira dans la facturation normale du mois. Passé la date limite, la règle de clôture dit que la visite n'est plus jamais facturée.",
      byDate.map((l) => ({
        visite: l.visit.id,
        client: client(l.visit.clientId ?? ""),
        site: l.visit.site,
        type: l.visit.type ?? "",
        date: l.visit.date!,
        dateLimite: r.limit(l),
        montantHt: Math.round(l.amount * 100) / 100,
      })),
      (l) => l.montantHt,
    ),
    contratsAReproposer: list<ContratAReproposer>(
      "Clients au contrat échu qui appellent encore",
      "Le montant est l'ancien prix annuel, pas un gain. Le client peut refuser.",
      r.ended
        .filter((e) => e.calls.length > 0)
        .map(({ contract, calls, visits }) => ({
          contrat: contract.id,
          client: client(contract.clientId),
          formule: contract.formule,
          depuis: contract.fin!,
          prixAnnuelHt: contract.prixAnnuelHt,
          appels: calls.length,
          visites: visits,
          dernierAppel: calls[calls.length - 1],
        })),
      (l) => l.prixAnnuelHt,
    ),
    contratsARenouveler: list<ContratARenouveler>(
      `Contrats qui s'arrêtent sous ${RENOUVELER_JOURS} jours si personne ne signe`,
      "Les conditions demandent d'envoyer la proposition un mois avant la fin. Cette date est parfois déjà passée.",
      contracts
        .filter((c) => c.statut === "actif" && c.reconduction === "expresse" && runsOn(c, PERIODE.fin))
        .map((c) => ({ c, end: endOfTerm(c) }))
        // The day before the export counts: the contract has just ended and the file still says it runs.
        .filter(({ end }) => end >= PERIODE.fin && end < horizon)
        .sort((a, b) => a.end.localeCompare(b.end))
        .map(({ c, end }) => ({
          contrat: c.id,
          client: client(c.clientId),
          formule: c.formule,
          echeance: end,
          proposerAvant: oneMonthBefore(end),
          prixAnnuelHt: c.prixAnnuelHt,
        })),
      (l) => l.prixAnnuelHt,
    ),
  };
}

// ---------- the answer ----------

export function answerLosses(input: LossInput, nameOf: NameOf): PertesResponse {
  const started = performance.now();
  const r = countLosses(input);
  const fuites = leaks(r);
  const total = fuites.reduce((s, f) => s + f.montant, 0);
  const retours = fuites[0].montant + fuites[1].montant;
  const aFaireLundi = monday(r, input.contracts, nameOf);
  const parSite = [...r.check].map(([site, c]) => ({ site, ...c, taux: ratio(c.justes, c.factures) }));
  const factures = parSite.reduce((s, c) => s + c.factures, 0);
  const justes = parSite.reduce((s, c) => s + c.justes, 0);
  return {
    moteur: "cloud",
    calculeLe: new Date().toISOString(),
    dureeMs: Math.round(performance.now() - started),
    periode: PERIODE,
    dateReference: EXPORT_DAY,
    avertissement:
      "Ce sont des pertes constatées, aux tarifs de Brévane. Ce n'est pas ce que Prome rapporte, et ce n'est pas une part du million demandé : le million est un résultat, ce total est une valeur au tarif.",
    objectif: {
      montant: OBJECTIF,
      texte: "Ce que le comité de direction demande : environ 1 M€ de résultat par an de mieux.",
      source: "cr_codir_2026-11-19.md",
    },
    total: {
      montant: total,
      texte: `${eur(total)} en douze mois, aux tarifs de Brévane, hors taxes, une fois retiré ce qui est rentré autrement.`,
    },
    partRetours: {
      montant: retours,
      part: ratio(retours, total),
      texte: `${pct(retours / Math.max(1, total), 0)} du total vient des retours. Une facture ne récupère pas cet argent : il faut éviter le retour.`,
    },
    fuites,
    aFaireLundi,
    controle: {
      factures,
      justes,
      taux: ratio(justes, factures),
      parSite,
      texte: `La même règle, essayée sur ${n0(factures)} vraies factures de visites en 24 mois, retrouve le montant exact dans ${pct(justes / Math.max(1, factures))} des cas. Lyon est plus bas : des clients sous contrat y sont parfois facturés au tarif plein.`,
    },
  };
}

const kept = shared("pertes", () => ({ answer: null as PertesResponse | null }));

/** Reads the files and answers GET /api/pertes. Counted once by server, then kept. */
export function pertes(): PertesResponse {
  return (kept.answer ??= answerLosses(
    {
      visits: getAllVisits(),
      contracts: getContracts(),
      invoices: getInvoices(),
      contractOfMachine: (id) => getMachine(id)?.contratId ?? null,
      price: (ref) => getPart(ref)?.prixVenteHt ?? null,
      callDays: getCallDays,
    },
    getClient,
  ));
}
