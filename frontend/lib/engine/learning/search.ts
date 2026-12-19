// Prome compares ideas by itself: one by one, it tries every piece of information the list of
// probable parts does not use yet. The list of ideas (`IDEAS`) is written by us, the choice is not.
//
// Trying many ideas makes it likely that one looks good by luck. Three protections:
// 1. the ideas are compared on year 1 only: learned on 8 months, compared on the next 4;
// 2. the bar rises with the number of ideas already tried (`barFor`): 2 times the uncertainty for
//    one idea, about 2.9 times for 14;
// 3. only the idea that passes goes to year 2, once, with the exam of every other rule.
// If no idea passes the bar, nothing is learned, and the journal says so.
import { YEAR2_START, barFor, judge, measure, runExam, type ExamResult, type Pair, type Window } from "./exam.ts";
import { cut, parisBreakdowns, type History } from "./history.ts";
import { BASE, learn, type Info, type PartCase, type Settings } from "./model.ts";

/** Year 1: learned before this day, compared from this day to the end of year 1. */
export const CHOICE_START = "2025-08-01";
/** Gap expected on year 2, said before the test: 2 points. Below, the list does not change enough to matter. */
export const EXPECTED_PARTS = 0.02;

export interface Idea {
  id: string;
  /** What Prome tries to use. */
  text: string;
  apply: (s: Settings) => Settings;
  /** What a good result does not prove. Shown with the lesson. */
  limit?: string;
}

const info = (id: Info, text: string): Idea => ({
  id,
  text,
  apply: (s) => ({ ...s, infos: [...s.infos, id] }),
});

export const IDEAS: Idea[] = [
  info("modele", "Le modèle exact de la machine"),
  info("age", "La tranche d'âge de la machine"),
  info("saison", "La saison"),
  info("dernierePiece", "La dernière pièce remplacée sur la machine"),
  info("typeClient", "Le type de client"),
  info("contrat", "Le contrat de maintenance"),
  info("priorite", "La priorité notée à l'appel"),
  info("fluide", "Le gaz de la machine"),
  info("emplacement", "L'emplacement de la machine"),
  info("panneRecente", "Une panne récente sur la machine"),
  { id: "motsCourts", text: "Les mots de trois lettres du client", apply: (s) => ({ ...s, shortWords: true }) },
  { id: "retours", text: "Les pièces posées aux visites de retour", apply: (s) => ({ ...s, returns: true }) },
  { id: "lyon", text: "Les pannes de l'autre site, Lyon", apply: (s) => ({ ...s, lyon: true }) },
  {
    id: "autresMarques",
    text: "Les pannes des autres marques",
    apply: (s) => ({ ...s, otherBrands: true }),
    limit: "Une partie du gain vient de la liste de base, faible quand elle a peu de cas sur une marque.",
  },
];

export interface Try {
  idea: Idea;
  round: number;
  /** Measured on the last 4 months of year 1. */
  gap: number;
  uncertainty: number;
  chosen: boolean;
}

export interface SearchResult {
  tries: Try[];
  /** The bar of the last round, in times the uncertainty. */
  bar: number;
  learnedCases: number;
  comparedCases: number;
  /** Ideas allowed to sit the exam, with the settings before and after each one. */
  found: { idea: Idea; without: Settings; with: Settings }[];
}

/** Hits of the top 3 on each question, after learning before a day. */
export function hits(h: History, settings: Settings, learnedBefore: string, questions: PartCase[]): (0 | 1)[] {
  const model = learn(h.cases, learnedBefore, settings, h.exists);
  return questions.map((q) => (model.rank(q).includes(q.ref) ? 1 : 0));
}

const pairs = (before: (0 | 1)[], after: (0 | 1)[]): Pair[] =>
  before.map((b, i) => ({ before: b, after: after[i], cluster: String(i) }));

/** Reads year 1 only: the history is cut before anything else. */
export function searchIdeas(full: History, ideas: Idea[] = IDEAS): SearchResult {
  const h = cut(full, YEAR2_START);
  const questions = parisBreakdowns(h).filter((c) => c.date >= CHOICE_START);
  const learnedCases = parisBreakdowns(h).length - questions.length;
  const tries: Try[] = [];
  const found: SearchResult["found"] = [];
  let current = BASE;
  let left = ideas;
  let bar = barFor(ideas.length);
  for (let round = 1; left.length > 0; round++) {
    const before = hits(h, current, CHOICE_START, questions);
    const now = left.map((idea) => {
      const m = measure({ kind: "pairs", rows: pairs(before, hits(h, idea.apply(current), CHOICE_START, questions)) });
      return { m, idea, round, gap: m?.gap ?? 0, uncertainty: m?.uncertainty ?? 0, chosen: false };
    });
    tries.push(...now);
    bar = barFor(tries.length);
    const passed = now.filter((t) => judge(t.m, EXPECTED_PARTS, bar) === "gardee").sort((a, b) => b.gap - a.gap);
    if (passed.length === 0) break;
    const best = passed[0];
    best.chosen = true;
    const next = best.idea.apply(current);
    found.push({ idea: best.idea, without: current, with: next });
    current = next;
    left = left.filter((i) => i !== best.idea);
  }
  return { tries, bar, learnedCases, comparedCases: questions.length, found };
}

/** The single exam of an idea that passed the bar on year 1. `bar`: the one of every exam on year 2. */
export function examIdea(h: History, f: { without: Settings; with: Settings }, bar: number): ExamResult {
  return runExam((w: Window) => {
    const questions = parisBreakdowns(h).filter((c) => c.date >= w.from && c.date < w.to);
    return {
      kind: "pairs",
      rows: pairs(
        hits(h, f.without, w.learnedBefore, questions),
        hits(h, f.with, w.learnedBefore, questions),
      ),
    };
  }, EXPECTED_PARTS, bar);
}
