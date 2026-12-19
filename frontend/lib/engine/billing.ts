// What a visit is worth under the written conditions of Brévane, and the invoice that answers it.
// Sources: grille_tarifaire_2026.md (prices) and conditions_contrats_2026.md (who pays what).
// pertes.test.mjs reads the two documents again and fails if a price here is not theirs.
import type { Contract, Formule, Invoices, Site, Visit } from "../data/index.ts";

export const TARIFS: Record<Site, { deplacement: number; heure: number; controle: number }> = {
  Gennevilliers: { deplacement: 79, heure: 92, controle: 145 },
  Vénissieux: { deplacement: 69, heure: 86, controle: 135 },
};
/** « Un rapport qui n'est pas facturé six semaines après l'intervention ne l'est plus jamais. » */
export const DELAI_JOURS = 42;

const DAY = 86400000;
export const addDays = (date: string, n: number): string => new Date(Date.parse(date) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string): number => Math.round((Date.parse(to) - Date.parse(from)) / DAY);
export const sameAmount = (a: number, b: number): boolean => Math.abs(a - b) < 0.02;

/** Labour by half hour started, one hour at least. A few durations are typed with a minus sign: the invoices ignore it. */
export function labour(visit: Visit): number {
  const halfHours = Math.max(2, Math.ceil(Math.abs(visit.dureeMin ?? 0) / 30));
  return (halfHours / 2) * TARIFS[visit.site].heure;
}

export interface Files {
  contractById: Map<string, Contract>;
  contractByClient: Map<string, Contract>;
  /** The contract a machine is attached to (parc_equipements.csv). */
  contractOfMachine: (machineId: string) => string | null;
  /** Selling price of a part, excluding tax. */
  price: (ref: string) => number | null;
}

export const partsPrice = (visit: Visit, files: Files): number =>
  visit.pieces.reduce((sum, p) => sum + (files.price(p.ref) ?? 0) * p.quantite, 0);

export const runsOn = (contract: Contract, date: string): boolean =>
  contract.debut <= date && (contract.fin === null || date <= contract.fin);

/**
 * The contract that covers a visit: the one written on it, else the one of the machine. A bon without a machine
 * number is read with the contract of the client. A machine that is not attached is not covered.
 * The client file is not compared: some clients exist twice, with the contract under the other file.
 */
export function contractOf(visit: Visit, files: Files): Contract | null {
  if (!visit.date || !visit.clientId) return null;
  const id = visit.contratId ?? (visit.machineId ? files.contractOfMachine(visit.machineId) : null);
  const contract = id ? files.contractById.get(id) : visit.machineId ? null : files.contractByClient.get(visit.clientId);
  return contract && runsOn(contract, visit.date) ? contract : null;
}

/** What the conditions let Brévane invoice for a visit, excluding tax. */
export function owed(visit: Visit, formule: Formule | null, files: Files): number {
  const { deplacement, controle } = TARIFS[visit.site];
  if (visit.statut === "client_absent") return formule ? 0 : deplacement;
  if (visit.statut !== "terminee") return 0;
  if (visit.type === "controle_etancheite") return formule ? 0 : controle;
  if (visit.type !== "depannage" && visit.type !== "revisite") return 0;
  const parts = formule === "Premium" ? 0 : partsPrice(visit, files);
  // A return: the travel is never invoiced, the labour only without a contract.
  if (visit.type === "revisite") return parts + (formule ? 0 : labour(visit));
  return parts + (formule === null ? deplacement : 0) + (formule === null || formule === "Essentiel" ? labour(visit) : 0);
}

export interface Matched {
  /** Amount invoiced, by visit id. With the Lyon invoices that had no number of bon. */
  amounts: Map<string, number>;
  /** How many Lyon invoices were matched, by what decided: the right amount, the price without a contract, the date only. */
  byAmount: number;
  byFullPrice: number;
  byDate: number;
  /** Lyon invoices that no visit explains. */
  alone: number;
}

/** Gives each Lyon invoice without a number to one visit of the same client, done before it, the closest in time. */
export function matchInvoices(visits: Visit[], invoices: Invoices, files: Files): Matched {
  const amounts = new Map(invoices.byVisit);
  const waiting = new Map<string, Visit[]>();
  for (const v of visits) {
    if (v.site !== "Vénissieux" || !v.date || !v.clientId || amounts.has(v.id) || owed(v, null, files) <= 0) continue;
    const list = waiting.get(v.clientId);
    if (list) list.push(v);
    else waiting.set(v.clientId, [v]);
  }
  let left = [...invoices.withoutVisit].sort((a, b) => a.date.localeCompare(b.date));
  const round = (maxDays: number, fits: (visit: Visit, amount: number) => boolean): number => {
    const before = left.length;
    left = left.filter(({ clientId, date, montantHt }) => {
      let best: { visit: Visit; days: number } | null = null;
      for (const visit of waiting.get(clientId) ?? []) {
        const days = daysBetween(visit.date!, date);
        if (amounts.has(visit.id) || days < 0 || days > maxDays || !fits(visit, montantHt)) continue;
        if (!best || days < best.days) best = { visit, days };
      }
      if (best) amounts.set(best.visit.id, montantHt);
      return !best;
    });
    return before - left.length;
  };
  const byAmount = round(60, (v, amount) => sameAmount(owed(v, contractOf(v, files)?.formule ?? null, files), amount));
  // Lyon sometimes invoices a client under contract at the full price.
  const byFullPrice = round(60, (v, amount) => sameAmount(owed(v, null, files), amount));
  const byDate = round(DELAI_JOURS, () => true);
  return { amounts, byAmount, byFullPrice, byDate, alone: left.length };
}
