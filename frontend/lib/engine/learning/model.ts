// The one counting model behind every list of probable parts (parts.ts, the exam, the curve).
// Plain counting, no AI model. Cases are added one by one, so the history can be replayed day by day.
//
// Base: how often each part was used for this machine type and brand, corrected by the words of the
// symptom (naive Bayes with a small smoothing).
// `Settings` switches on what Prome may learn to use: see search.ts for how each one is tried.
import type { Site } from "../../data/index.ts";

/** What the caller or the files already say about the machine, the client or the season. */
export type Info =
  | "modele"
  | "age"
  | "saison"
  | "dernierePiece"
  | "typeClient"
  | "contrat"
  | "priorite"
  | "fluide"
  | "emplacement"
  | "panneRecente";
export type Infos = Partial<Record<Info, string>>;

/** One past visit with the part that was used. */
export interface PartCase {
  /** Visit date "YYYY-MM-DD". */
  date: string;
  type: string;
  marque: string;
  symptome: string | null;
  /** First part reference cited in the compte rendu. */
  ref: string;
  site?: Site;
  /** A return visit, not the first breakdown visit. */
  retour?: boolean;
  infos?: Infos;
}

export interface Settings {
  /** Also learn from the other brands of the same machine type. */
  otherBrands: boolean;
  /** Also learn from the cases of Lyon. */
  lyon: boolean;
  /** Also learn from return visits. */
  returns: boolean;
  /** Also read the words of 3 letters in the symptom. */
  shortWords: boolean;
  infos: Info[];
}
export const BASE: Settings = { otherBrands: false, lyon: false, returns: false, shortWords: false, infos: [] };
/** True when nothing was learned. Compares the content: the same settings may come from another copy of this module. */
export const isBase = (s: Settings): boolean => JSON.stringify(s) === JSON.stringify(BASE);

export interface Question {
  type: string;
  marque: string;
  symptome: string | null;
  infos?: Infos;
}

// ---------- words ----------

const STOP = new Set([
  "depuis", "notre", "avec", "dans", "plus", "tous", "cette", "nuit", "matin", "bonjour", "pouvez", "vous",
]);
const STOP3 = new Set(["les", "des", "une", "est", "que", "qui", "sur", "aux", "par", "son", "ses", "nos", "mes"]);

const plain = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

/** Words of 4 letters or more, lower case, no accents, without filler words. */
export function symptomWords(s: string | null): string[] {
  if (!s) return [];
  return [...new Set(plain(s).match(/[a-z]{4,}/g) ?? [])].filter((w) => !STOP.has(w));
}

/** Same, with the words of 3 letters ("eau", "gaz", "pas"). */
function symptomWords3(s: string | null): string[] {
  if (!s) return [];
  return [...new Set(plain(s).match(/[a-z]{3,}/g) ?? [])].filter((w) => !STOP.has(w) && !STOP3.has(w));
}

// The words of a case are cut once, then kept as long as the case itself.
const longWords = new WeakMap<object, string[]>();
const allWords = new WeakMap<object, string[]>();

function wordsOf(q: { symptome: string | null }, short: boolean): string[] {
  const kept = short ? allWords : longWords;
  let w = kept.get(q);
  if (!w) kept.set(q, (w = short ? symptomWords3(q.symptome) : symptomWords(q.symptome)));
  return w;
}

// ---------- counting ----------

/** Smoothing of a symptom word. */
const WORD = 0.2;
/** Smoothing of an extra information: worth 20 average cases, so a rare value says little. */
const INFO = 20;
/** Weight of the other brands when choosing the reference inside a part family. Chosen on year 1. */
const NUMBER = 10;

const inc = <K>(m: Map<K, number>, k: K) => m.set(k, (m.get(k) ?? 0) + 1);

function child<K, V>(m: Map<K, V>, k: K, make: () => V): V {
  let v = m.get(k);
  if (v === undefined) m.set(k, (v = make()));
  return v;
}

interface Token {
  total: number;
  byLabel: Map<string, number>;
}

/** Counts labels (a part, or a part family) and the words seen with them. */
class Counter {
  n = 0;
  labels = new Map<string, number>();
  private words = new Map<string, Token>();
  private infos = new Map<string, Token>();

  add(label: string, words: string[], infos: string[]): void {
    this.n++;
    inc(this.labels, label);
    for (const w of words) this.see(this.words, w, label);
    for (const i of infos) this.see(this.infos, i, label);
  }

  private see(m: Map<string, Token>, key: string, label: string): void {
    const t = child(m, key, () => ({ total: 0, byLabel: new Map<string, number>() }));
    t.total++;
    inc(t.byLabel, label);
  }

  /** Weight of each label, not normalised. */
  weights(words: string[], infos: string[]): Map<string, number> {
    const w = words.map((x) => this.words.get(x)).filter((t) => t !== undefined);
    const i = infos.map((x) => this.infos.get(x)).filter((t) => t !== undefined);
    const out = new Map<string, number>();
    for (const [label, k] of this.labels) {
      let v = k / this.n;
      for (const t of w)
        v *= ((t.byLabel.get(label) ?? 0) + WORD) / (k + 1) / ((t.total + WORD) / (this.n + 1));
      for (const t of i) {
        const share = t.total / this.n;
        v *= ((t.byLabel.get(label) ?? 0) + INFO * share) / (k + INFO) / share;
      }
      out.set(label, v);
    }
    return out;
  }
}

/** "POMPE-FRI-100" -> ["POMPE", "FRI", "100"]. Parts common to every brand have the code "UNI". */
const split = (ref: string): string[] => ref.split("-");
const SHARED = "UNI";

interface Scored {
  ref: string;
  score: number;
  n: number;
}
const isBefore = (a: Scored, b: Scored): boolean =>
  a.score !== b.score ? a.score > b.score : a.n !== b.n ? a.n > b.n : a.ref.localeCompare(b.ref) < 0;

export class PartModel {
  readonly settings: Settings;
  /** Says if a reference exists in the catalogue: a reference is never invented. */
  private readonly exists: (ref: string) => boolean;

  private learned = 0;
  private byBrand = new Map<string, Counter>();
  private byType = new Map<string, Counter>();
  private ownRefs = new Map<string, Map<string, number>>();
  private numbers = new Map<string, Map<string, number>>();
  /** Reference of each number of a family for a brand, or null when the catalogue does not have it. */
  private references = new Map<string, Map<string, string | null>>();
  private brandCode = new Map<string, string>();
  private sharedFamilies = new Set<string>();

  constructor(settings: Settings = BASE, exists: (ref: string) => boolean = () => true) {
    this.settings = settings;
    this.exists = exists;
  }

  /** Does this setting learn from the case? */
  accepts(c: PartCase): boolean {
    return (this.settings.lyon || c.site !== "Vénissieux") && (this.settings.returns || !c.retour);
  }

  private tokens(infos: Infos | undefined): string[] {
    if (this.settings.infos.length === 0) return [];
    return this.settings.infos.map((i) => `${i}=${infos?.[i] ?? "?"}`);
  }

  add(c: PartCase): void {
    this.learned++;
    const words = wordsOf(c, this.settings.shortWords);
    const infos = this.tokens(c.infos);
    const group = `${c.type}|${c.marque}`;
    child(this.byBrand, group, () => new Counter()).add(c.ref, words, infos);
    if (!this.settings.otherBrands) return;
    const [family, code, number] = split(c.ref);
    child(this.byType, c.type, () => new Counter()).add(family, words, infos);
    inc(child(this.ownRefs, `${group}|${family}`, () => new Map<string, number>()), c.ref);
    inc(child(this.numbers, family, () => new Map<string, number>()), number);
    if (code === SHARED) this.sharedFamilies.add(family);
    else this.brandCode.set(c.marque, code);
  }

  /** Every case learned. */
  get size(): number {
    return this.learned;
  }
  /** Past cases of this type and brand. */
  casesOf(type: string, marque: string): number {
    return this.byBrand.get(`${type}|${marque}`)?.n ?? 0;
  }
  /** Past cases of this type and brand where this part was used. */
  casesWith(type: string, marque: string, ref: string): number {
    return this.byBrand.get(`${type}|${marque}`)?.labels.get(ref) ?? 0;
  }
  /** Past cases of this type, other brands, where a part of the same family was used. 0 in the base setting. */
  otherBrandCases(type: string, marque: string, ref: string): number {
    const family = split(ref)[0];
    let own = 0;
    for (const v of this.ownRefs.get(`${type}|${marque}|${family}`)?.values() ?? []) own += v;
    return (this.byType.get(type)?.labels.get(family) ?? 0) - own;
  }

  /** Probability of each part. Sums to 1, or empty when nothing similar was ever seen. */
  probabilities(q: Question): Map<string, number> {
    const words = wordsOf(q, this.settings.shortWords);
    const infos = this.tokens(q.infos);
    const raw = this.settings.otherBrands
      ? this.throughFamilies(q, words, infos)
      : (this.byBrand.get(`${q.type}|${q.marque}`)?.weights(words, infos) ?? new Map<string, number>());
    let sum = 0;
    for (const v of raw.values()) sum += v;
    if (sum === 0) sum = 1;
    for (const [ref, v] of raw) raw.set(ref, v / sum);
    return raw;
  }

  /** The part family from every brand of this type, then the reference for this brand. */
  private throughFamilies(q: Question, words: string[], infos: string[]): Map<string, number> {
    const out = new Map<string, number>();
    const families = this.byType.get(q.type)?.weights(words, infos);
    if (!families) return out;
    for (const [family, weight] of families) {
      const code = this.sharedFamilies.has(family) ? SHARED : this.brandCode.get(q.marque);
      if (!code) continue;
      const own = this.ownRefs.get(`${q.type}|${q.marque}|${family}`);
      const numbers = this.numbers.get(family) as Map<string, number>;
      const known = child(this.references, `${family}-${code}`, () => new Map<string, string | null>());
      let ownTotal = 0;
      if (own) for (const v of own.values()) ownTotal += v;
      let total = 0;
      for (const v of numbers.values()) total += v;
      for (const [number, k] of numbers) {
        let ref = known.get(number);
        if (ref === undefined) {
          const name = `${family}-${code}-${number}`;
          known.set(number, (ref = this.exists(name) ? name : null));
        }
        if (ref === null) continue;
        out.set(ref, (weight * ((own?.get(ref) ?? 0) + (NUMBER * k) / total)) / (ownTotal + NUMBER));
      }
    }
    return out;
  }

  /** Best first. Ties: more past cases, then alphabetical order. */
  rank(q: Question, limit = 3): string[] {
    return this.best(q, this.probabilities(q), limit);
  }

  /** The `limit` best parts of `scores`. Keeps a short sorted list instead of sorting every part. */
  best(q: Question, scores: Map<string, number>, limit: number): string[] {
    const own = this.byBrand.get(`${q.type}|${q.marque}`)?.labels;
    const top: Scored[] = [];
    for (const [ref, score] of scores) {
      if (top.length === limit && score < top[limit - 1].score) continue;
      const x = { ref, score, n: own?.get(ref) ?? 0 };
      let i = top.length;
      while (i > 0 && isBefore(x, top[i - 1])) i--;
      top.splice(i, 0, x);
      if (top.length > limit) top.pop();
    }
    return top.map((x) => x.ref);
  }
}

/** Learns from the cases dated strictly before `before`. `cases` may be in any order. */
export function learn(
  cases: PartCase[],
  before: string,
  settings: Settings = BASE,
  exists?: (ref: string) => boolean,
): PartModel {
  const m = new PartModel(settings, exists);
  for (const c of cases) if (c.date < before && m.accepts(c)) m.add(c);
  return m;
}
