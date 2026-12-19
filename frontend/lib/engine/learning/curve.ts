// The history replayed day by day, over 24 months. Each breakdown gets its list of probable parts
// from the cases of the days before it, then joins the memory. The future is never read.
import type { PointCourbe, PointCourbeMois } from "../../api/types.ts";
import { YEAR2_START } from "./exam.ts";
import { parisBreakdowns, type History } from "./history.ts";
import { BASE, PartModel, type PartCase, type Settings } from "./model.ts";

interface Tally {
  n: number;
  base: number;
  learned: number;
}

const rate = (k: number, n: number) => Math.round((k / n) * 1000) / 1000;
const quarter = (date: string) => `${date.slice(0, 4)}-T${Math.ceil(Number(date.slice(5, 7)) / 3)}`;

/**
 * `learned`: the settings with the lessons Prome kept. They only count from year 2 on, because
 * they were chosen on year 1: before that day Prome did not have them yet.
 */
export function learningCurve(
  h: History,
  learned: Settings | null,
): { courbe: PointCourbe[]; courbeMois: PointCourbeMois[] } {
  const base = new PartModel(BASE, h.exists);
  const better = learned ? new PartModel(learned, h.exists) : null;
  // Everything a setting may learn from, in date order. Only the breakdowns of Paris are scored.
  const questions = new Set(parisBreakdowns(h));
  const months = new Map<string, Tally>();
  const quarters = new Map<string, Tally>();
  const count = (m: Map<string, Tally>, key: string, b: boolean, l: boolean) => {
    const t = m.get(key) ?? { n: 0, base: 0, learned: 0 };
    t.n++;
    if (b) t.base++;
    if (l) t.learned++;
    m.set(key, t);
  };

  let i = 0;
  while (i < h.cases.length) {
    const day = h.cases[i].date;
    const today: PartCase[] = [];
    while (i < h.cases.length && h.cases[i].date === day) today.push(h.cases[i++]);
    for (const c of today) {
      if (!questions.has(c)) continue;
      const b = base.rank(c).includes(c.ref);
      const l = better !== null && day >= YEAR2_START && better.rank(c).includes(c.ref);
      count(months, day.slice(0, 7), b, l);
      count(quarters, quarter(day), b, l);
    }
    for (const c of today) {
      if (base.accepts(c)) base.add(c);
      if (better?.accepts(c)) better.add(c);
    }
  }

  const withLessons = (t: Tally, isYear2: boolean) => (better && isYear2 ? rate(t.learned, t.n) : null);
  return {
    // A quarter counts as "with lessons" from the first full one: 2026-T1.
    courbe: [...quarters].map(([trimestre, t]) => ({
      trimestre,
      top3: rate(t.base, t.n),
      top3AvecLecons: withLessons(t, trimestre >= "2026-T1"),
      nbCas: t.n,
    })),
    courbeMois: [...months].map(([mois, t]) => ({
      mois,
      top3: rate(t.base, t.n),
      top3AvecLecons: withLessons(t, mois >= YEAR2_START.slice(0, 7)),
      nbCas: t.n,
    })),
  };
}
