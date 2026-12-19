// Past breakdowns that sound like what the caller says: at most 3, shown as facts, never as a score.
// The Mac compares the meaning (bge-m3). Without it, rules of vocabulary and the words in common do it here.
// Either way the answer is read again from our own files: the Mac only gives visit numbers.
import { getAllVisits, getMachine, getPart } from "../../data/index.ts";
import type { Visit } from "../../data/index.ts";
import type { PanneSemblable } from "../../api/types.ts";
import { shared } from "../../shared.ts";
import { symptomWords } from "../learning/model.ts";
import { refsChangees, rienFait } from "../recurrence.ts";
import { sensesOf, type Sense } from "./senses.ts";

export const SHOWN = 3;
/** Cases asked to the Mac: some have no part, or the same distance. The shown ones are chosen here. */
export const ASKED = 40;

export interface SimilarQuestion {
  /** What the caller says, in their own words. */
  symptom: string;
  type: string;
  marque: string | null;
  /** The date wall: nothing dated this day or later is ever read. */
  before: string;
}

/** One case given by the Mac. Only the number and the distance are used. */
export interface MacCase {
  id: string;
  distance: number;
}

/**
 * A breakdown settled by changing a part, on a known machine, with the words of the client.
 * Most parts are ordered on the first visit and fitted on the return visit, which names the first one (`origine`).
 */
interface Settled {
  visit: Visit;
  type: string;
  marque: string | null;
  ref: string;
  /** Day the part was fitted. The date wall stands here: before that day, nobody knew. */
  fittedOn: string;
  words: string[];
  senses: Set<Sense>;
}

interface Memory {
  byId: Map<string, Settled>;
  byType: Map<string, Settled[]>;
}

const kept = shared("similar", () => ({ memory: null as Memory | null }));

function memory(): Memory {
  if (kept.memory) return kept.memory;
  const byId = new Map<string, Settled>();
  const byType = new Map<string, Settled[]>();
  /** The part fitted on a visit that settled the breakdown. */
  const fitted = (v: Visit) => (v.statut === "terminee" && v.resultat === "resolu" && v.date ? refsChangees(v)[0] : undefined);
  const returnOf = new Map<string, Visit>();
  for (const v of getAllVisits()) if (v.type === "revisite" && v.origine && fitted(v)) returnOf.set(v.origine, v);
  for (const visit of getAllVisits()) {
    if (visit.type !== "depannage" || visit.statut !== "terminee" || rienFait(visit)) continue;
    if (!visit.symptome || !visit.date || !visit.machineId) continue;
    const machine = getMachine(visit.machineId);
    const settledBy = fitted(visit) ? visit : returnOf.get(visit.id);
    const ref = settledBy && fitted(settledBy);
    if (!machine?.type || !ref) continue;
    // The return names the first visit. Its machine number is often missing, but another number is a doubt.
    if (settledBy.machineId !== null && settledBy.machineId !== visit.machineId) continue;
    const s: Settled = {
      visit,
      type: machine.type,
      marque: machine.marque,
      ref,
      fittedOn: settledBy.date as string,
      words: symptomWords(visit.symptome),
      senses: sensesOf(visit.symptome, machine.type),
    };
    byId.set(visit.id, s);
    const list = byType.get(machine.type);
    if (list) list.push(s);
    else byType.set(machine.type, [s]);
  }
  return (kept.memory = { byId, byType });
}

/** The right kind of machine, and everything about the breakdown known before the day. */
const mayShow = (s: Settled, q: SimilarQuestion): boolean =>
  s.type === q.type &&
  (q.marque === null || s.marque === q.marque) &&
  (s.visit.date as string) < q.before &&
  s.fittedOn < q.before;

/** Breakdowns that may be shown for this question. Also the number of rows read by `byWords`. */
const readable = (q: SimilarQuestion): Settled[] => (memory().byType.get(q.type) ?? []).filter((s) => mayShow(s, q));
export const countReadable = (q: SimilarQuestion): number => readable(q).length;

interface Ranked {
  s: Settled;
  /** Smaller is closer. */
  distance: number;
}

/** Closest first. The same words said many times: the most recent visits. */
function show(found: Ranked[]): PanneSemblable[] {
  const order = (a: Ranked, b: Ranked) =>
    a.distance - b.distance ||
    (b.s.visit.date as string).localeCompare(a.s.visit.date as string) ||
    a.s.visit.id.localeCompare(b.s.visit.id);
  return found
    .sort(order)
    .slice(0, SHOWN)
    .map(({ s }) => ({
      visite: s.visit.id,
      date: s.visit.date as string,
      machine: { id: s.visit.machineId as string, type: s.type, marque: s.marque },
      motsDuClient: s.visit.symptome as string,
      piece: { ref: s.ref, libelle: getPart(s.ref)?.libelle.trim() ?? s.ref, poseeLe: s.fittedOn },
    }));
}

/**
 * The cases of the Mac, read again here: known visit, settled with a part, right machine type, before the day.
 * `checked`: when the rules recognise what the client means, a case with another meaning is dropped.
 */
export function fromMac(q: SimilarQuestion, cases: MacCase[], checked = true): PanneSemblable[] {
  const meant = checked ? [...sensesOf(q.symptom, q.type)] : [];
  const found: Ranked[] = [];
  for (const c of cases) {
    const s = memory().byId.get(c.id);
    if (!s || !mayShow(s, q) || (meant.length > 0 && !meant.some((m) => s.senses.has(m)))) continue;
    found.push({ s, distance: Math.round(c.distance * 1000) });
  }
  return show(found);
}

/**
 * The breakdowns to show. The Mac proposes, the rules drop what contradicts the client, then complete up to 3.
 * Measured on sentences nobody here had read (phrases-blind.json): alone, the rules were right more often than the Mac.
 */
export function similarBreakdowns(q: SimilarQuestion, cases: MacCase[] | null): { list: PanneSemblable[]; byMac: number } {
  const mac = cases ? fromMac(q, cases) : [];
  const known = new Set(mac.map((p) => p.visite));
  const more = mac.length < SHOWN ? byWords(q).filter((p) => !known.has(p.visite)) : [];
  return { list: [...mac, ...more].slice(0, SHOWN), byMac: mac.length };
}

/** Under a third of what the caller says is found again: that is not a similar breakdown. */
const MIN_SHARED = 1 / 3;

/**
 * Without the Mac: first what the client means (senses.ts), then the words in common.
 * - A meaning is recognised: only the breakdowns with the same meaning, the closest words first.
 * - None is: the words alone must be enough. Nothing in common gives an empty list, nothing is made up.
 * A rare word weighs more than a common one, and a word that only one of the two sentences has counts against.
 */
export function byWords(q: SimilarQuestion): PanneSemblable[] {
  const asked = symptomWords(q.symptom);
  const cases = readable(q);
  if (cases.length === 0) return [];
  const seen = new Map<string, number>();
  for (const s of cases) for (const w of s.words) seen.set(w, (seen.get(w) ?? 0) + 1);
  const weight = (w: string) => Math.log((cases.length + 1) / ((seen.get(w) ?? 0) + 0.5));
  const sum = (words: string[]) => words.reduce((t, w) => t + weight(w), 0);
  const total = sum(asked);
  const closeness = (s: Settled) => {
    const common = sum(asked.filter((w) => s.words.includes(w)));
    const all = total + sum(s.words.filter((w) => !asked.includes(w)));
    return { common, distance: all > 0 ? Math.round(1000 * (1 - common / all)) : 1000 };
  };

  const meant = sensesOf(q.symptom, q.type);
  const sameSense: Ranked[] = [];
  for (const s of cases) {
    const shared = [...meant].filter((m) => s.senses.has(m)).length;
    // Two meanings found again come before one, whatever the words.
    if (shared > 0) sameSense.push({ s, distance: closeness(s).distance - 2000 * shared });
  }
  if (sameSense.length > 0) return show(sameSense);

  return show(
    cases
      .map((s) => ({ s, ...closeness(s) }))
      .filter(({ common }) => common > 0 && common >= MIN_SHARED * total),
  );
}
