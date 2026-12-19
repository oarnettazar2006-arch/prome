// Ranks the parts to check for a breakdown, from the symptom, the machine type and the brand.
// Plain counting, no AI model: it runs the same on the Mac and in the cloud.
//
// Method: how often each part was the one used for this type and brand (past cases),
// corrected by the words of the symptom (naive Bayes with a small smoothing).
// Optionally combined with similar past cases from a search engine (`similar`).
// Date wall: only cases strictly before `before` are read.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getMachinesOfClient, getVisitsOfMachine } from "../data/index.ts";
import type { Machine, Site, Visit } from "../data/index.ts";

/** One past breakdown with the part that fixed it. */
export interface PartCase {
  /** Visit date "YYYY-MM-DD". */
  date: string;
  type: string;
  marque: string;
  symptome: string | null;
  /** First part reference cited in the compte rendu. */
  ref: string;
}

/** A past case returned by a search engine: the part used, and the cosine distance (0 = identical). */
export interface SimilarCase {
  ref: string;
  distance: number;
}

export interface RankInput {
  type: string;
  marque: string;
  symptome: string | null;
  /** Day of the proposal. Cases dated this day or later are never read. */
  before: string;
  similar?: SimilarCase[];
  /** Past cases. Default: every finished breakdown of the dataset. */
  cases?: PartCase[];
  limit?: number;
}

export interface RankedPart {
  ref: string;
  /** Relative weight, 0 to 2 (simple + search). Not shown to users. */
  score: number;
  /** Past cases of this type and brand where this part was used. */
  casSemblables: number;
}

export interface RankResult {
  ranked: RankedPart[];
  /** Past cases of this type and brand. */
  nbCas: number;
}

/** Number of similar cases read from the search engine. */
export const SIMILAR_K = 40;

const STOP = new Set([
  "depuis", "notre", "avec", "dans", "plus", "tous", "cette", "nuit", "matin", "bonjour", "pouvez", "vous",
]);

/** Words of 4 letters or more, lower case, no accents, without filler words. */
export function symptomWords(s: string | null): string[] {
  if (!s) return [];
  const plain = s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const found = plain.match(/[a-z]{4,}/g) ?? [];
  return [...new Set(found)].filter((w) => !STOP.has(w));
}

// ---------- cases from the dataset ----------

function toCase(v: Visit, type: string | null, marque: string | null): PartCase | null {
  if (v.type !== "depannage" || v.statut !== "terminee" || !v.date) return null;
  if (!type || !marque || v.piecesCitees.length === 0) return null;
  return { date: v.date, type, marque, symptome: v.symptome, ref: v.piecesCitees[0] };
}

const casesCache = new Map<string, PartCase[]>();

/** Every finished breakdown with a part cited and a known machine, oldest first. */
export function casesFromData(sites?: Site[]): PartCase[] {
  const key = sites ? [...sites].sort().join(",") : "all";
  const hit = casesCache.get(key);
  if (hit) return hit;
  const out: PartCase[] = [];
  const seenMachine = new Set<string>();
  for (const m of allMachines()) {
    if (seenMachine.has(m.id)) continue;
    seenMachine.add(m.id);
    if (sites && !sites.includes(m.site)) continue;
    for (const v of getVisitsOfMachine(m.id)) {
      if (sites && !sites.includes(v.site)) continue;
      const c = toCase(v, m.type, m.marque);
      if (c) out.push(c);
    }
  }
  out.sort((a, b) => a.date.localeCompare(b.date));
  casesCache.set(key, out);
  return out;
}

// ---------- statistics per type and brand, before a date ----------

interface Stats {
  n: number;
  F: Map<string, number>;
  H: Map<string, { total: number; byRef: Map<string, number> }>;
}

interface Index {
  groups: Map<string, PartCase[]>;
  stats: Map<string, Stats>;
}

const indexes = new WeakMap<PartCase[], Index>();

function indexOf(cases: PartCase[]): Index {
  let ix = indexes.get(cases);
  if (!ix) {
    const groups = new Map<string, PartCase[]>();
    for (const c of cases) {
      const k = c.type + "|" + c.marque;
      const a = groups.get(k);
      if (a) a.push(c);
      else groups.set(k, [c]);
    }
    for (const a of groups.values()) a.sort((x, y) => x.date.localeCompare(y.date));
    ix = { groups, stats: new Map() };
    indexes.set(cases, ix);
  }
  return ix;
}

function statsFor(ix: Index, type: string, marque: string, before: string): Stats {
  const k = type + "|" + marque + "|" + before;
  const hit = ix.stats.get(k);
  if (hit) return hit;
  const s: Stats = { n: 0, F: new Map(), H: new Map() };
  for (const c of ix.groups.get(type + "|" + marque) ?? []) {
    if (c.date >= before) break; // sorted: the wall
    s.n++;
    s.F.set(c.ref, (s.F.get(c.ref) ?? 0) + 1);
    for (const w of symptomWords(c.symptome)) {
      let h = s.H.get(w);
      if (!h) s.H.set(w, (h = { total: 0, byRef: new Map() }));
      h.total++;
      h.byRef.set(c.ref, (h.byRef.get(c.ref) ?? 0) + 1);
    }
  }
  ix.stats.set(k, s);
  return s;
}

/** Part probabilities from frequencies, corrected by each word of the symptom. Sums to 1. */
function simple(s: Stats, words: string[]): Map<string, number> {
  const out = new Map<string, number>();
  let sum = 0;
  for (const [ref, k] of s.F) {
    let v = k / s.n;
    for (const w of words) {
      const h = s.H.get(w);
      if (h) v *= ((h.byRef.get(ref) ?? 0) + 0.2) / (k + 1) / ((h.total + 0.2) / (s.n + 1));
    }
    out.set(ref, v);
    sum += v;
  }
  if (sum === 0) sum = 1;
  for (const [ref, v] of out) out.set(ref, v / sum);
  return out;
}

/** Part weights from similar cases: (1 - distance)^4, normalised. */
function fromSimilar(similar: SimilarCase[]): Map<string, number> {
  const out = new Map<string, number>();
  let sum = 0;
  for (const c of similar.slice(0, SIMILAR_K)) {
    const w = Math.max(1 - c.distance, 0) ** 4;
    out.set(c.ref, (out.get(c.ref) ?? 0) + w);
    sum += w;
  }
  if (sum === 0) sum = 1;
  for (const [ref, v] of out) out.set(ref, v / sum);
  return out;
}

/**
 * Parts to check, best first. Empty when no past case matches this type and brand before `before`.
 * Without `similar`: frequencies and symptom words. With it: both added, as in the measured method.
 */
export function rankParts(input: RankInput): RankResult {
  const ix = indexOf(input.cases ?? casesFromData());
  const s = statsFor(ix, input.type, input.marque, input.before);
  if (s.n === 0) return { ranked: [], nbCas: 0 };
  const base = simple(s, symptomWords(input.symptome));
  const search = input.similar && input.similar.length > 0 ? fromSimilar(input.similar) : null;
  const total = new Map<string, number>();
  for (const [ref, v] of base) total.set(ref, v);
  if (search) for (const [ref, v] of search) total.set(ref, (total.get(ref) ?? 0) + v);
  const ranked = [...total]
    .map(([ref, score]) => ({ ref, score, casSemblables: s.F.get(ref) ?? 0 }))
    .sort((a, b) => b.score - a.score || b.casSemblables - a.casSemblables || a.ref.localeCompare(b.ref))
    .slice(0, input.limit ?? 3);
  return { ranked, nbCas: s.n };
}

// ---------- machines of the dataset ----------

let machinesCache: Machine[] | null = null;

/**
 * Every machine owned by a client that has at least one visit.
 * The data reader has no "list all" call, so the client ids come from the prepared visit table.
 */
export function allMachines(): Machine[] {
  if (machinesCache) return machinesCache;
  const raw = JSON.parse(readFileSync(join(process.cwd(), "lib", "data", "generated", "visites.json"), "utf8")) as {
    cols: string[];
    dict: string[];
    rows: (string | number | null)[][];
  };
  const col = raw.cols.indexOf("clientId");
  const ids = new Set<string>();
  for (const r of raw.rows) {
    const v = r[col];
    if (typeof v === "number") ids.add(raw.dict[v]);
  }
  const out: Machine[] = [];
  for (const id of ids) out.push(...getMachinesOfClient(id));
  machinesCache = out;
  return out;
}
