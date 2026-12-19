// Past breakdowns that sound like what the caller says: at most 3, shown as facts, never as a score.
// The Mac compares the meaning (bge-m3). Without it, the words are compared here.
// Either way the answer is read again from our own files: the Mac only gives visit numbers.
import { getAllVisits, getMachine, getPart } from "../../data/index.ts";
import type { Visit } from "../../data/index.ts";
import type { PanneSemblable } from "../../api/types.ts";
import { shared } from "../../shared.ts";
import { symptomWords } from "../learning/model.ts";
import { refsChangees, rienFait } from "../recurrence.ts";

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

/** A breakdown settled by changing a part, on a known machine, with the words of the client. */
interface Settled {
  visit: Visit;
  type: string;
  marque: string | null;
  ref: string;
  words: string[];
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
  for (const visit of getAllVisits()) {
    if (visit.type !== "depannage" || visit.statut !== "terminee" || visit.resultat !== "resolu" || rienFait(visit)) continue;
    if (!visit.symptome || !visit.date || !visit.machineId) continue;
    const machine = getMachine(visit.machineId);
    const ref = refsChangees(visit)[0];
    if (!machine?.type || !ref) continue;
    const s: Settled = { visit, type: machine.type, marque: machine.marque, ref, words: symptomWords(visit.symptome) };
    byId.set(visit.id, s);
    const list = byType.get(machine.type);
    if (list) list.push(s);
    else byType.set(machine.type, [s]);
  }
  return (kept.memory = { byId, byType });
}

/** Breakdowns that may be shown for this question. Also the number of rows read by `byWords`. */
function readable(q: SimilarQuestion): Settled[] {
  return (memory().byType.get(q.type) ?? []).filter(
    (s) => (s.visit.date as string) < q.before && (q.marque === null || s.marque === q.marque),
  );
}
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
      piece: { ref: s.ref, libelle: getPart(s.ref)?.libelle.trim() ?? s.ref },
    }));
}

/** The cases of the Mac, read again here: known visit, settled with a part, right machine type, before the day. */
export function fromMac(q: SimilarQuestion, cases: MacCase[]): PanneSemblable[] {
  const found: Ranked[] = [];
  for (const c of cases) {
    const s = memory().byId.get(c.id);
    if (!s || s.type !== q.type || (s.visit.date as string) >= q.before) continue;
    if (q.marque !== null && s.marque !== q.marque) continue;
    found.push({ s, distance: Math.round(c.distance * 1000) });
  }
  return show(found);
}

/** Under a third of what the caller says is found again: that is not a similar breakdown. */
const MIN_SHARED = 1 / 3;

/**
 * Without the Mac: the words in common. A rare word weighs more than a common one, and a word that only
 * one of the two sentences has counts against. No word in common: an empty list, nothing is made up.
 */
export function byWords(q: SimilarQuestion): PanneSemblable[] {
  const asked = symptomWords(q.symptom);
  const cases = readable(q);
  if (asked.length === 0 || cases.length === 0) return [];
  const seen = new Map<string, number>();
  for (const s of cases) for (const w of s.words) seen.set(w, (seen.get(w) ?? 0) + 1);
  const weight = (w: string) => Math.log((cases.length + 1) / ((seen.get(w) ?? 0) + 0.5));
  const sum = (words: string[]) => words.reduce((t, w) => t + weight(w), 0);
  const total = sum(asked);
  const found: Ranked[] = [];
  for (const s of cases) {
    const common = sum(asked.filter((w) => s.words.includes(w)));
    if (common <= 0 || common < MIN_SHARED * total) continue;
    const all = total + sum(s.words.filter((w) => !asked.includes(w)));
    found.push({ s, distance: Math.round(1000 * (1 - common / all)) });
  }
  return show(found);
}
