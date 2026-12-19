// The two years of visits, in the shape the exams need. Everything is plain data, so a test can
// change it, and `cut` can remove the future before anything is learned.
import { getAllVisits, getClient, getPart, getTechnicians } from "../../data/index.ts";
import type { Client, Machine, Visit } from "../../data/index.ts";
import { shared } from "../../shared.ts";
import { allMachines } from "../parts.ts";
import { rienFait } from "../recurrence.ts";
import { recurrenceOf } from "../technician.ts";
import type { Infos, PartCase } from "./model.ts";

const PARIS = "Gennevilliers";
const DAY = 86400000;

export const shiftDays = (iso: string, days: number): string =>
  new Date(Date.parse(iso + "T00:00:00Z") + days * DAY).toISOString().slice(0, 10);
const daysBetween = (from: string, to: string): number => (Date.parse(to) - Date.parse(from)) / DAY;

/** One finished visit of Paris, breakdown or return, with a known machine and technician. */
export interface FinishedVisit {
  date: string;
  machineId: string;
  clientId: string;
  type: string;
  technician: string;
  breakdown: boolean;
  /** Settled on this visit. */
  ok: boolean;
  /** The fault was already coming back on this machine that day (same rule as the proposals). */
  comesBack: boolean;
}

/** One breakdown reported by a client of Paris, on the day of the call. */
export interface Breakdown {
  date: string;
  machineId: string;
  clientId: string;
}

export interface MachineFacts {
  id: string;
  clientId: string;
  type: string;
  /** Day it was put into service, or null. */
  since: string | null;
}

export interface History {
  /** Every case with a part, both sites, breakdowns and returns. Sorted by date. */
  cases: PartCase[];
  visits: FinishedVisit[];
  breakdowns: Breakdown[];
  machines: MachineFacts[];
  /** Level of each technician. Used to compare like with like, never returned. */
  levels: Map<string, string>;
  /** Rows read from the prepared files. */
  rowsRead: number;
  exists: (ref: string) => boolean;
}

export function ageBand(since: string | null, date: string): string {
  if (!since) return "inconnu";
  const years = daysBetween(since, date) / 365;
  if (years < 5) return "moins de 5 ans";
  if (years < 10) return "5 à 10 ans";
  if (years < 15) return "10 à 15 ans";
  return "15 ans et plus";
}

const SEASON = ["hiver", "hiver", "printemps", "printemps", "printemps", "été", "été", "été", "automne", "automne", "automne", "hiver"];

/**
 * What is known at the moment of the call, and nothing else: only visits strictly before `date` are read.
 * `visits`: the visits of this machine. `call`: what the caller's file says that day.
 */
export function infosAt(
  machine: Machine,
  client: Client | null,
  visits: Visit[],
  date: string,
  call: { priorite: string | null; contrat: boolean },
): Infos {
  let lastPart = "aucune";
  let lastBreakdown: string | null = null;
  for (const v of visits) {
    if (!v.date || v.date >= date || v.statut !== "terminee" || rienFait(v)) continue;
    if (v.resultat === "resolu" && v.piecesCitees.length > 0) lastPart = v.piecesCitees[0].split("-")[0];
    if (v.type === "depannage" || v.type === "revisite") lastBreakdown = v.date;
  }
  return {
    modele: machine.modele ?? "?",
    age: ageBand(machine.miseEnService, date),
    saison: SEASON[Number(date.slice(5, 7)) - 1],
    dernierePiece: lastPart,
    typeClient: client?.segment?.toLowerCase() ?? "?",
    contrat: call.contrat ? "oui" : "non",
    priorite: call.priorite ?? "?",
    fluide: machine.fluide ?? "?",
    emplacement: machine.localisation ?? "?",
    panneRecente: lastBreakdown === null ? "jamais" : daysBetween(lastBreakdown, date) <= 90 ? "90 jours" : "ancienne",
  };
}

const kept = shared("history", () => ({ history: null as History | null }));

/** Reads the dataset once, then kept in memory. No result is kept: only the cases. */
export function loadHistory(): History {
  if (kept.history) return kept.history;
  const all = getAllVisits();
  const machines = new Map(allMachines().map((m) => [m.id, m]));
  const byMachine = new Map<string, Visit[]>();
  for (const v of all) {
    if (!v.machineId || !v.date) continue;
    const list = byMachine.get(v.machineId);
    if (list) list.push(v);
    else byMachine.set(v.machineId, [v]);
  }

  const cases: PartCase[] = [];
  const visits: FinishedVisit[] = [];
  const breakdowns: Breakdown[] = [];
  for (const [machineId, list] of byMachine) {
    const m = machines.get(machineId);
    if (!m || !m.type) continue;
    const key = (v: Visit) => `${v.date}|${v.id}`;
    list.sort((a, b) => (key(a) < key(b) ? -1 : 1));
    const client = getClient(m.clientId);
    for (const v of list) {
      const isBreakdown = v.type === "depannage";
      if (!isBreakdown && v.type !== "revisite") continue;
      const date = v.date as string;
      const paris = m.site === PARIS && v.site === PARIS;
      if (paris && isBreakdown && v.statut !== "annulee")
        breakdowns.push({ date: v.dateDemande ?? date, machineId, clientId: m.clientId });
      // Nobody at the door: the call above is real, but this is neither a success, nor a failure, nor a first look.
      if (v.statut !== "terminee" || rienFait(v)) continue;
      if (paris && v.technicien)
        visits.push({
          date,
          machineId,
          clientId: m.clientId,
          type: m.type,
          technician: v.technicien,
          breakdown: isBreakdown,
          ok: v.resultat === "resolu",
          comesBack: isBreakdown && recurrenceOf(machineId, date) !== null,
        });
      if (m.marque && v.piecesCitees.length > 0)
        cases.push({
          date,
          type: m.type,
          marque: m.marque,
          symptome: v.symptome,
          ref: v.piecesCitees[0],
          site: paris ? PARIS : "Vénissieux",
          retour: !isBreakdown,
          infos: infosAt(m, client, list, date, { priorite: v.priorite, contrat: v.contratId !== null }),
        });
    }
  }
  const byDate = (a: { date: string }, b: { date: string }) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  cases.sort(byDate);
  visits.sort(byDate);
  breakdowns.sort(byDate);

  kept.history = {
    cases,
    visits,
    breakdowns,
    machines: [...machines.values()]
      .filter((m) => m.site === PARIS && m.type !== null)
      .map((m) => ({ id: m.id, clientId: m.clientId, type: m.type as string, since: m.miseEnService })),
    levels: new Map(getTechnicians().map((t) => [t.matricule, t.niveau ?? "inconnu"])),
    rowsRead: all.length,
    exists: (ref) => getPart(ref) !== null,
  };
  return kept.history;
}

/**
 * The date wall: the same history without anything dated `before` or later.
 * Everything that learns receives the result of `cut`, so it cannot read the future by mistake.
 */
export function cut(h: History, before: string): History {
  const past = <T extends { date: string }>(list: T[]): T[] => list.filter((x) => x.date < before);
  return { ...h, cases: past(h.cases), visits: past(h.visits), breakdowns: past(h.breakdowns) };
}

/** The breakdowns of Paris with a part: the only cases used to test a list of probable parts. */
export function parisBreakdowns(h: History): PartCase[] {
  return h.cases.filter((c) => c.site === PARIS && !c.retour);
}
