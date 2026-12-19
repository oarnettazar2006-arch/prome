// Ranks the parts to check for a breakdown, from the symptom, the machine type and the brand.
// Plain counting, no AI model: it runs the same on the Mac and in the cloud.
//
// The counting itself is in learning/model.ts, shared with the exam of the lessons.
// Date wall: only cases strictly before `before` are read.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getMachinesOfClient, getPart, getVisitsOfMachine } from "../data/index.ts";
import type { Machine, Site, Visit } from "../data/index.ts";
import { shared } from "../shared.ts";
import { BASE, PartModel, symptomWords } from "./learning/model.ts";
import type { Infos, PartCase, Settings } from "./learning/model.ts";

export { symptomWords };
export type { PartCase };

export interface RankInput {
  type: string;
  marque: string;
  symptome: string | null;
  /** Day of the proposal. Cases dated this day or later are never read. */
  before: string;
  /** Past cases. Default: every finished breakdown of the dataset. */
  cases?: PartCase[];
  limit?: number;
  /** What Prome has learned to use. Default: the base count, without any lesson. */
  settings?: Settings;
  /** Only read when a lesson uses them. */
  infos?: Infos;
  /** Parts that a kept correction puts first, in this order. */
  first?: string[];
}

export interface RankedPart {
  ref: string;
  /** Relative weight, 0 to 1. Not shown to users. */
  score: number;
  /** Past cases of this type and brand where this part was used. */
  casSemblables: number;
  /** Past cases of this type, other brands, where a part of the same family was used. 0 without the lesson. */
  casAutresMarques: number;
}

export interface RankResult {
  ranked: RankedPart[];
  /** Past cases of this type and brand. */
  nbCas: number;
  /** Every past case the count was learned from, all machines. */
  nbLues: number;
}

// ---------- cases from the dataset ----------

function toCase(v: Visit, type: string | null, marque: string | null): PartCase | null {
  if (v.type !== "depannage" || v.statut !== "terminee" || !v.date) return null;
  if (!type || !marque || v.piecesCitees.length === 0) return null;
  return { date: v.date, type, marque, symptome: v.symptome, ref: v.piecesCitees[0] };
}

const casesCache = shared("cases", () => new Map<string, PartCase[]>());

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

// ---------- one model per day of proposal ----------

/** Models kept in memory per list of cases. Bounded: the day comes from the request. */
const MODELS_KEPT = 8;
const models = shared("models", () => new WeakMap<PartCase[], Map<string, PartModel>>());

function modelFor(cases: PartCase[], before: string, settings: Settings): PartModel {
  let kept = models.get(cases);
  if (!kept) models.set(cases, (kept = new Map()));
  const key = `${before}|${JSON.stringify(settings)}`;
  const hit = kept.get(key);
  if (hit) return hit;
  const m = new PartModel(settings, (ref) => getPart(ref) !== null);
  for (const c of cases) if (c.date < before) m.add(c); // the wall
  if (kept.size >= MODELS_KEPT) kept.delete(kept.keys().next().value as string);
  kept.set(key, m);
  return m;
}

/** Parts to check, best first. Empty when nothing was seen on this machine type and brand before `before`. */
export function rankParts(input: RankInput): RankResult {
  const model = modelFor(input.cases ?? casesFromData(), input.before, input.settings ?? BASE);
  const nbCas = model.casesOf(input.type, input.marque);
  const nbLues = model.size;
  const total = model.probabilities(input);
  if (total.size === 0) return { ranked: [], nbCas, nbLues };
  const limit = input.limit ?? 3;
  const list = model.best(input, total, limit);
  const first = input.first ?? [];
  // A corrected part goes first, so it weighs as much as the best one when a van is chosen.
  for (const ref of first) total.set(ref, total.get(list[0]) as number);
  const ranked = [...first, ...list.filter((ref) => !first.includes(ref))].slice(0, limit).map((ref) => ({
    ref,
    score: total.get(ref) as number,
    casSemblables: model.casesWith(input.type, input.marque, ref),
    casAutresMarques: model.otherBrandCases(input.type, input.marque, ref),
  }));
  return { ranked, nbCas, nbLues };
}

// ---------- machines of the dataset ----------

const kept = shared("machines", () => ({ machines: null as Machine[] | null }));

/**
 * Every machine owned by a client that has at least one visit.
 * The data reader has no "list all" call, so the client ids come from the prepared visit table.
 */
export function allMachines(): Machine[] {
  if (kept.machines) return kept.machines;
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
  return (kept.machines = out);
}
