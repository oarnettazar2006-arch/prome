// The five rules people already believe in, put through the exam.
// Each rule is written before its test: what it measures, and the gap it expects.
// Success of a visit = settled on that visit. No rate of a person ever leaves this file:
// people are only compared by group, and the groups are only used to compute one gap.
import { YEAR2, YEAR2_START, measure, type Grouped, type Pair, type Sample, type Window } from "./exam.ts";
import { ageBand, cut, shiftDays, type FinishedVisit, type History } from "./history.ts";

export interface KnownRule {
  id: string;
  /** The belief, in one sentence. */
  text: string;
  /** What is compared, said before the test. */
  measures: string;
  /** Gap expected before the test. 0.05 = 5 points. */
  expected: number;
  /** How many times year 2 was read for this rule. Each one raises the bar of every rule. */
  tries: number;
  sample: (h: History, w: Window) => Sample;
  /** What the verdict does not say, measured now. */
  limit?: (h: History) => string | null;
}

/**
 * Gap expected from a habit of dispatch or of inspection: 5 points. The same for every rule, so the
 * bar cannot be chosen after seeing a result. Below, it is not worth changing how people work.
 */
const USEFUL_GAP = 0.05;

const inWindow = (date: string, w: Window) => date >= w.from && date < w.to;

/** Breakdown visits of the window. */
const tested = (h: History, w: Window): FinishedVisit[] => h.visits.filter((v) => v.breakdown && inWindow(v.date, w));
const ok = (v: FinishedVisit): 0 | 1 => (v.ok ? 1 : 0);

// ---------- 1. send back the same technician ----------

/** Only machines already visited: the same technician comes back, or someone else does. */
function sameTechnician(h: History, w: Window): Sample {
  const seenBy = new Map<string, { date: string; technician: string }[]>();
  for (const v of h.visits) {
    const list = seenBy.get(v.machineId);
    if (list) list.push(v);
    else seenBy.set(v.machineId, [v]);
  }
  const rows: Grouped[] = [];
  for (const v of tested(h, w)) {
    const past = (seenBy.get(v.machineId) ?? []).filter((x) => x.date < v.date);
    if (past.length === 0) continue;
    rows.push({
      withRule: past.some((x) => x.technician === v.technician),
      ok: ok(v),
      stratum: `${v.type}|${h.levels.get(v.technician)}`,
      cluster: v.technician,
    });
  }
  return { kind: "groups", rows };
}

// ---------- 2. send the one who did best on this machine type ----------

/** Breakdowns needed before comparing a technician with the others on a machine type. */
const HABIT_CASES = 15;

/**
 * Who did better than the colleagues of the same level on each machine type.
 * Comparing inside a level removes the level itself, which is another rule.
 */
export function learnHabits(past: History): Map<string, boolean> {
  const count = new Map<string, { k: number; n: number; group: string }>();
  for (const v of past.visits) {
    if (!v.breakdown) continue;
    const key = `${v.technician}|${v.type}`;
    const c = count.get(key) ?? { k: 0, n: 0, group: `${v.type}|${past.levels.get(v.technician)}` };
    c.n++;
    if (v.ok) c.k++;
    count.set(key, c);
  }
  const groups = new Map<string, { key: string; rate: number }[]>();
  for (const [key, c] of count) {
    if (c.n < HABIT_CASES) continue;
    const list = groups.get(c.group) ?? [];
    list.push({ key, rate: c.k / c.n });
    groups.set(c.group, list);
  }
  const out = new Map<string, boolean>();
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    list.sort((a, b) => b.rate - a.rate || a.key.localeCompare(b.key));
    const half = Math.floor(list.length / 2);
    list.forEach((x, i) => {
      if (i < half) out.set(x.key, true);
      else if (i >= list.length - half) out.set(x.key, false);
    });
  }
  return out;
}

function bestOnType(h: History, w: Window): Sample {
  const habits = learnHabits(cut(h, w.learnedBefore));
  const rows: Grouped[] = [];
  for (const v of tested(h, w)) {
    const best = habits.get(`${v.technician}|${v.type}`);
    if (best === undefined) continue;
    rows.push({ withRule: best, ok: ok(v), stratum: `${v.type}|${h.levels.get(v.technician)}`, cluster: v.technician });
  }
  return { kind: "groups", rows };
}

// ---------- 3. the level of the technician ----------

/**
 * The group of seniors and confirmed technicians against the group of juniors, on every breakdown.
 * First written for the faults that come back only. An independent review showed the same gap on the
 * other faults, so the rule now speaks about the level. Year 2 was read twice: it counts as two tries.
 */
function levelGroups(h: History, w: Window, only: (v: FinishedVisit) => boolean = () => true): Sample {
  const rows: Grouped[] = [];
  for (const v of tested(h, w)) {
    const level = h.levels.get(v.technician);
    if (!only(v) || (level !== "senior" && level !== "confirmé" && level !== "junior")) continue;
    rows.push({ withRule: level !== "junior", ok: ok(v), stratum: v.type, cluster: v.technician });
  }
  return { kind: "groups", rows };
}

/** Is the gap special to the faults that come back? */
function levelLimit(h: History): string | null {
  const back = measure(levelGroups(h, YEAR2, (v) => v.comesBack));
  const other = measure(levelGroups(h, YEAR2, (v) => !v.comesBack));
  if (!back || !other) return null;
  const fr = (x: number) => (100 * x).toFixed(1).replace(".", ",");
  const apart = Math.abs(back.gap - other.gap) > 2 * Math.hypot(back.uncertainty, other.uncertainty);
  return `${fr(back.gap)} points d'écart sur les pannes qui reviennent, ${fr(other.gap)} sur les autres : ${
    apart ? "l'effet n'est pas le même." : "l'effet du niveau est général, pas propre aux pannes qui reviennent."
  }`;
}

// ---------- 4. one breakdown brings another at the same client ----------

const DOMINO_DAYS = 30;

/** Witness period: the same client and the same days, one year earlier. */
function domino(h: History, w: Window): Sample {
  const byClient = new Map<string, { date: string; machineId: string }[]>();
  for (const b of h.breakdowns) {
    const list = byClient.get(b.clientId);
    if (list) list.push(b);
    else byClient.set(b.clientId, [b]);
  }
  const other = (clientId: string, machineId: string, after: string): 0 | 1 => {
    const end = shiftDays(after, DOMINO_DAYS);
    return (byClient.get(clientId) ?? []).some((x) => x.machineId !== machineId && x.date > after && x.date <= end) ? 1 : 0;
  };
  const rows: Pair[] = [];
  for (const b of h.breakdowns) {
    // The 30 days must fit in the dataset, after the breakdown and one year earlier.
    if (!inWindow(b.date, w) || shiftDays(b.date, DOMINO_DAYS) >= w.to) continue;
    rows.push({
      before: other(b.clientId, b.machineId, shiftDays(b.date, -365)),
      after: other(b.clientId, b.machineId, b.date),
      cluster: b.clientId,
    });
  }
  return { kind: "pairs", rows };
}

// ---------- 5. three breakdowns in a year ----------

const FRAGILE = 3;

/** Machines with at least three breakdowns in the 12 months before `before`. */
export function learnFragile(past: History, before: string): Set<string> {
  const since = shiftDays(before, -365);
  const n = new Map<string, number>();
  for (const b of past.breakdowns) if (b.date >= since) n.set(b.machineId, (n.get(b.machineId) ?? 0) + 1);
  return new Set([...n].filter(([, k]) => k >= FRAGILE).map(([id]) => id));
}

function fragile(h: History, w: Window): Sample {
  const weak = learnFragile(cut(h, w.learnedBefore), w.learnedBefore);
  const broke = new Set(h.breakdowns.filter((b) => inWindow(b.date, w)).map((b) => b.machineId));
  const rows: Grouped[] = [];
  for (const m of h.machines) {
    if (m.since !== null && m.since >= w.from) continue;
    rows.push({
      withRule: weak.has(m.id),
      ok: broke.has(m.id) ? 1 : 0,
      stratum: `${m.type}|${ageBand(m.since, YEAR2_START)}`,
      cluster: m.clientId,
    });
  }
  return { kind: "groups", rows };
}

export const KNOWN_RULES: KnownRule[] = [
  {
    id: "meme-technicien",
    text: "Renvoyer le technicien qui a déjà vu la machine.",
    measures:
      "Pannes réglées à la première visite, sur des machines déjà vues : le même technicien contre un autre, à type d'appareil et niveau égaux.",
    expected: USEFUL_GAP,
    tries: 1,
    sample: sameTechnician,
  },
  {
    id: "habitude-appareil",
    text: "Envoyer celui qui réussit le mieux sur ce type d'appareil.",
    measures:
      "Pannes réglées à la première visite : la meilleure moitié de l'année 1 contre l'autre moitié, à type d'appareil et niveau égaux, 15 pannes au moins chacun.",
    expected: USEFUL_GAP,
    tries: 1,
    sample: bestOnType,
  },
  {
    id: "niveau-technicien",
    text: "Le groupe des seniors et confirmés règle plus de pannes à la première visite que le groupe des juniors.",
    measures: "Toutes les pannes réglées à la première visite : un groupe contre l'autre, à type d'appareil égal.",
    expected: USEFUL_GAP,
    tries: 2,
    sample: (h, w) => levelGroups(h, w),
    limit: levelLimit,
  },
  {
    id: "effet-domino",
    text: "Une panne en entraîne une autre chez le même client sous 30 jours.",
    measures:
      "Une autre machine du client en panne dans les 30 jours, contre les mêmes jours chez le même client un an plus tôt.",
    expected: USEFUL_GAP,
    tries: 1,
    sample: domino,
  },
  {
    id: "trois-pannes",
    text: "Une machine à trois pannes dans l'année retombe plus souvent en panne.",
    measures:
      "Machines en panne au moins une fois pendant la période : trois pannes ou plus dans les 12 mois d'avant, contre moins de trois, à type et âge égaux.",
    expected: USEFUL_GAP,
    tries: 1,
    sample: fragile,
  },
];
