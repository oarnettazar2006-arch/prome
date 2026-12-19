// The exam every rule must pass. Pure statistics: no data access, no AI model.
//
// Learn on year 1, check on year 2. A rule says before the test what it measures and the gap it expects.
// Verdict, from the measured gap, its uncertainty (one standard error) and the bar (`barFor`):
// - "gardee": the gap reaches the one announced AND is above the bar AND enough cases really change;
// - "rejetee": the data rule out the gap announced;
// - "pas_assez_de_cas": everything in between. Under 30 cases, nothing is ever concluded.
// A kept rule is looked at again on the last three months. They belong to year 2, so this can only
// remove a rule, never prove it: no gap there, or a negative one, and the rule is not kept.

export const YEAR2_START = "2025-12-01";
export const RETEST_START = "2026-09-01";
/** First day after the dataset. */
export const DATA_END = "2026-12-01";
/** Cases needed in each compared group. Below, the normal approximation means nothing. */
export const MIN_CASES = 30;
/** Cases where the proposal must really change. Four or five wins out of 47 can be luck. */
export const MIN_CHANGED = 10;
/** The bar of a single test: twice the uncertainty. It rises when several are run, see `barFor`. */
const SINGLE_BAR = 2;

/** One case replayed twice: without the rule, then with it. 1 = success. */
export interface Pair {
  before: 0 | 1;
  after: 0 | 1;
  /** Cases that are not independent share a cluster (same client, same technician). */
  cluster: string;
}

/** One case of a comparison between two groups. */
export interface Grouped {
  /** True when the rule was followed in this case. */
  withRule: boolean;
  ok: 0 | 1;
  /** Only cases of the same stratum are compared (same machine type, same level...). */
  stratum: string;
  cluster: string;
}

export type Sample = { kind: "pairs"; rows: Pair[] } | { kind: "groups"; rows: Grouped[] };

export interface Measure {
  /** Rate without the rule, 0 to 1. */
  before: number;
  /** Rate with the rule. `after - before` is always `gap`. */
  after: number;
  gap: number;
  /** One standard error of the gap. */
  uncertainty: number;
  /** Cases tested. */
  n: number;
  /** Size of the smallest compared group. */
  smallest: number;
  /** Cases whose result changes with the rule. Null when two groups are compared. */
  changed: number | null;
}

/** Square root of the sum of squared cluster totals, with the usual small-sample correction. */
function clusterError(influence: Map<string, number>): number {
  const g = influence.size;
  if (g < 2) return 0;
  let s = 0;
  for (const v of influence.values()) s += v * v;
  return Math.sqrt((s * g) / (g - 1));
}

function add(m: Map<string, number>, k: string, v: number): void {
  m.set(k, (m.get(k) ?? 0) + v);
}

function measurePairs(rows: Pair[]): Measure | null {
  const n = rows.length;
  if (n === 0) return null;
  let b = 0;
  let a = 0;
  let changed = 0;
  for (const r of rows) {
    b += r.before;
    a += r.after;
    if (r.before !== r.after) changed++;
  }
  const gap = (a - b) / n;
  const inf = new Map<string, number>();
  for (const r of rows) add(inf, r.cluster, (r.after - r.before - gap) / n);
  return { before: b / n, after: a / n, gap, uncertainty: clusterError(inf), n, smallest: n, changed };
}

/**
 * Difference of two rates inside each stratum, then averaged (Mantel-Haenszel weights).
 * A stratum with only one of the two groups says nothing and is left out.
 */
function measureGroups(rows: Grouped[]): Measure | null {
  const strata = new Map<string, Grouped[]>();
  for (const r of rows) {
    const s = strata.get(r.stratum);
    if (s) s.push(r);
    else strata.set(r.stratum, [r]);
  }
  const used: { list: Grouped[]; n1: number; n0: number; p1: number; p0: number; pooled: number; w: number }[] = [];
  let W = 0;
  for (const list of strata.values()) {
    let n1 = 0;
    let k1 = 0;
    let k0 = 0;
    for (const r of list) {
      if (r.withRule) {
        n1++;
        k1 += r.ok;
      } else k0 += r.ok;
    }
    const n0 = list.length - n1;
    if (n1 === 0 || n0 === 0) continue;
    const w = (n1 * n0) / (n1 + n0);
    used.push({ list, n1, n0, p1: k1 / n1, p0: k0 / n0, pooled: (k1 + k0) / list.length, w });
    W += w;
  }
  if (W === 0) return null;
  let before = 0;
  let after = 0;
  let N1 = 0;
  let N0 = 0;
  const inf = new Map<string, number>();
  for (const s of used) {
    before += (s.w / W) * s.p0;
    after += (s.w / W) * s.p1;
    N1 += s.n1;
    N0 += s.n0;
    const n = s.list.length;
    const fix = Math.sqrt(n / (n - 1));
    for (const r of s.list)
      add(inf, r.cluster, ((s.w / W) * fix * (r.ok - s.pooled)) / (r.withRule ? s.n1 : -s.n0));
  }
  return {
    before,
    after,
    gap: after - before,
    uncertainty: clusterError(inf),
    n: N1 + N0,
    smallest: Math.min(N1, N0),
    changed: null,
  };
}

export function measure(sample: Sample): Measure | null {
  return sample.kind === "pairs" ? measurePairs(sample.rows) : measureGroups(sample.rows);
}

// ---------- the bar ----------

/** Probability that a normal draw is above z. */
function upperTail(z: number): number {
  // Abramowitz and Stegun 26.2.17, error under 1e-7.
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI);
  const p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? p : 1 - p;
}

/**
 * The bar when `tries` tests are run: how many times the uncertainty the gap must reach, so that
 * the chance of keeping at least one useless rule stays the one of a single test at 2 (Bonferroni).
 * The same bar for everyone: the ideas Prome tries, the rules people believe in, the corrections.
 * 1 test: 2. 7 tests: about 2.7. 14 tests: about 2.9.
 */
export function barFor(tries: number): number {
  const target = upperTail(SINGLE_BAR) / Math.max(1, tries);
  let lo = SINGLE_BAR;
  let hi = 8;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (upperTail(mid) > target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

// ---------- the verdict ----------

export type ExamStatus = "gardee" | "rejetee" | "pas_assez_de_cas";

/** `expected`: the gap announced before the test, 0.05 for 5 points. `bar`: see `barFor`. */
export function judge(m: Measure | null, expected: number, bar: number): ExamStatus {
  if (!m || m.smallest < MIN_CASES) return "pas_assez_de_cas";
  if (m.gap + bar * m.uncertainty < expected) return "rejetee";
  const enoughChanges = m.changed === null || m.changed >= MIN_CHANGED;
  return m.gap >= expected && m.gap > bar * m.uncertainty && enoughChanges ? "gardee" : "pas_assez_de_cas";
}

/** Days `from` (included) to `to` (excluded). Only what is before `learnedBefore` may be learned. */
export interface Window {
  learnedBefore: string;
  from: string;
  to: string;
}

export const YEAR2: Window = { learnedBefore: YEAR2_START, from: YEAR2_START, to: DATA_END };
export const RETEST: Window = { learnedBefore: RETEST_START, from: RETEST_START, to: DATA_END };

export interface ExamResult {
  status: ExamStatus;
  expected: number;
  bar: number;
  year2: Measure | null;
  /** The last three months alone. */
  retest: Measure | null;
  /** True: above the bar on these three months alone. Null: too short to say. False: no gap left, or a negative one. */
  confirmed: boolean | null;
}

function lookAgain(m: Measure | null, bar: number): boolean | null {
  if (!m) return null;
  if (m.gap < 0) return false;
  if (m.smallest < MIN_CASES) return null;
  if (m.gap === 0) return false;
  return m.gap > bar * m.uncertainty ? true : null;
}

/** Runs the exam on year 2, then looks at the last three months alone. */
export function runExam(sampleOf: (w: Window) => Sample, expected: number, bar: number): ExamResult {
  const year2 = measure(sampleOf(YEAR2));
  const retest = measure(sampleOf(RETEST));
  const confirmed = lookAgain(retest, bar);
  let status = judge(year2, expected, bar);
  if (status === "gardee" && confirmed === false)
    status = (retest as Measure).smallest < MIN_CASES ? "pas_assez_de_cas" : "rejetee";
  return { status, expected, bar, year2, retest, confirmed };
}
