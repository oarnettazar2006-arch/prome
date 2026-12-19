// A human corrects a proposal: Prome draws one candidate rule from it.
// - A part becomes a rule (machine type, brand, one word of the symptom, part) and sits the exam.
// - A severity becomes a human rule: applied from then on, never scored, because the history has no
//   right answer for a severity.
// - A technician: the choice is noted, and no rule is drawn about a person.
// The text of the call and the reason given are data: they are only cut into words, never obeyed.
import { getMachine } from "../../data/index.ts";
import type { DecisionRequest, Fiche, Gravite, RegleGravite, RegleLecon, RegleMotPiece } from "../../api/types.ts";
import { RequestError } from "../errors.ts";
import { YEAR2_START, runExam, type ExamResult, type Window } from "./exam.ts";
import { cut, parisBreakdowns, type History } from "./history.ts";
import { learn, symptomWords, type PartCase, type PartModel, type Settings } from "./model.ts";

/**
 * Gap expected from a corrected part, said before the test: 10 points. The rule only touches the
 * calls with its word, so it must help at least one of them in ten.
 */
export const EXPECTED_CORRECTION = 0.1;
/** A word seen fewer times than this says nothing yet. */
const WORD_CASES = 5;

// ---------- models learned before a day, kept per history ----------

const learnedModels = new WeakMap<History, Map<string, PartModel>>();

function modelBefore(h: History, settings: Settings, before: string): PartModel {
  let kept = learnedModels.get(h);
  if (!kept) learnedModels.set(h, (kept = new Map()));
  const key = `${before}|${JSON.stringify(settings)}`;
  let m = kept.get(key);
  if (!m) kept.set(key, (m = learn(h.cases, before, settings, h.exists)));
  return m;
}

/** Forgets the learned models, so that the next exam really learns again. */
export function forgetModels(h: History): void {
  learnedModels.delete(h);
}

// ---------- the word of the rule ----------

/** Words that would make a rule nobody understands. */
const EMPTY_WORDS = new Set(["fait", "faire", "encore", "toujours", "etre", "merci"]);

/** Words of the symptom, without the name of the machine when something else is left. */
function candidates(symptome: string | null, type: string | null): string[] {
  const words = symptomWords(symptome);
  const name = new Set(symptomWords(type));
  const rest = words.filter((w) => !name.has(w) && !EMPTY_WORDS.has(w));
  return rest.length > 0 ? rest : words;
}

/**
 * The word most tied to this part on year 1. Year 2 is not read.
 * A part never seen with any of the words: the word heard most often.
 */
export function wordForPart(past: History, type: string, marque: string, ref: string, symptome: string | null): string | null {
  const group = parisBreakdowns(past).filter((c) => c.type === type && c.marque === marque);
  let best: { word: string; score: number; n: number } | null = null;
  for (const word of candidates(symptome, type)) {
    const seen = group.filter((c) => symptomWords(c.symptome).includes(word));
    // Divided by 5 more cases than seen: a word heard twice cannot win by luck.
    const score = seen.filter((c) => c.ref === ref).length / (seen.length + WORD_CASES);
    if (!best || score > best.score || (score === best.score && seen.length > best.n)) best = { word, score, n: seen.length };
  }
  return best?.word ?? null;
}

/** The most specific word already heard a few times for this machine type. */
function wordForSeverity(h: History, type: string | null, symptome: string | null): string | null {
  const group = h.cases.filter((c) => type === null || c.type === type);
  let best: { word: string; n: number } | null = null;
  for (const word of candidates(symptome, type)) {
    const n = group.reduce((k, c) => k + (symptomWords(c.symptome).includes(word) ? 1 : 0), 0);
    if (!best || (n >= WORD_CASES && (best.n < WORD_CASES || n < best.n))) best = { word, n };
  }
  return best?.word ?? null;
}

// ---------- the exam of a corrected part ----------

const concerns = (r: RegleMotPiece, type: string | null, marque: string | null, symptome: string | null) =>
  r.typeMachine === type && r.marque === marque && symptomWords(symptome).includes(r.mot);

/** The corrected part goes first, the others follow. */
export function withRule(list: string[], ref: string): string[] {
  return [ref, ...list.filter((x) => x !== ref)].slice(0, 3);
}

/** `settings`: what Prome already uses today. The correction must beat the current list, not an old one. */
export function examPartRule(h: History, rule: RegleMotPiece, settings: Settings): ExamResult {
  const all: PartCase[] = parisBreakdowns(h).filter((c) => concerns(rule, c.type, c.marque, c.symptome));
  return runExam((w: Window) => {
    const model = modelBefore(h, settings, w.learnedBefore);
    return {
      kind: "pairs",
      rows: all
        .filter((c) => c.date >= w.from && c.date < w.to)
        .map((c, i) => {
          const list = model.rank(c);
          return {
            before: list.includes(c.ref) ? (1 as const) : (0 as const),
            after: withRule(list, rule.ref).includes(c.ref) ? (1 as const) : (0 as const),
            cluster: String(i),
          };
        }),
    };
  }, EXPECTED_CORRECTION);
}

// ---------- from a decision to a rule ----------

const SEVERITIES: Gravite[] = ["P1", "P2", "P3"];

function machineOf(fiche: Fiche): { type: string | null; marque: string | null } {
  const known = fiche.machine ? getMachine(fiche.machine.id) : null;
  return { type: known?.type ?? null, marque: known?.marque ?? null };
}

/** The candidate rule of a correction, or null for a technician. Throws a RequestError when it cannot be drawn. */
export function ruleFromDecision(h: History, d: DecisionRequest): RegleLecon | null {
  if (d.champ === "technicien") return null;
  const { type, marque } = machineOf(d.fiche);
  if (d.champ === "gravite") {
    if (!SEVERITIES.includes(d.decide as Gravite))
      throw new RequestError("gravite_invalide", "La gravité doit être P1, P2 ou P3.");
    const mot = wordForSeverity(h, type, d.fiche.symptome);
    if (!mot) throw new RequestError("symptome_manquant", "Il faut les mots du client pour en tirer une règle.");
    return { type: "gravite", typeMachine: type, mot, niveau: d.decide as Gravite };
  }
  if (!h.exists(d.decide)) throw new RequestError("piece_inconnue", "Cette pièce n'est pas dans le catalogue.");
  if (!type || !marque)
    throw new RequestError("machine_inconnue", "Il faut une machine connue pour tester cette correction.");
  const mot = wordForPart(cut(h, YEAR2_START), type, marque, d.decide, d.fiche.symptome);
  if (!mot) throw new RequestError("symptome_manquant", "Il faut les mots du client pour en tirer une règle.");
  return { type: "piece", typeMachine: type, marque, mot, ref: d.decide };
}

// ---------- applying the rules ----------

/** Does this rule speak about this call? */
export function matches(rule: RegleLecon, machine: { type: string | null; marque: string | null }, symptome: string | null): boolean {
  if (rule.type === "piece") return concerns(rule, machine.type, machine.marque, symptome);
  return (rule.typeMachine === null || rule.typeMachine === machine.type) && symptomWords(symptome).includes(rule.mot);
}

/**
 * The severity a person asked for on calls like this one, or null. The last rule wins.
 * To be called by the engine of `POST /api/appels` after its own proposal.
 */
export function humanSeverity(fiche: Fiche, rules: RegleLecon[]): RegleGravite | null {
  const machine = machineOf(fiche);
  let found: RegleGravite | null = null;
  for (const r of rules) if (r.type === "gravite" && matches(r, machine, fiche.symptome)) found = r;
  return found;
}

/** Checks a rule that comes back from the browser. Its verdict is never trusted: the exam is run again. */
export function checkRule(v: unknown): RegleLecon {
  const bad = () => new RequestError("entree_invalide", "Une leçon est mal formée.");
  if (typeof v !== "object" || v === null) throw bad();
  const r = v as Record<string, unknown>;
  const text = (x: unknown): x is string => typeof x === "string" && x.length > 0 && x.length <= 100;
  if (!text(r.mot) || !/^[a-z]{4,40}$/.test(r.mot)) throw bad();
  if (r.type === "piece" && text(r.typeMachine) && text(r.marque) && text(r.ref))
    return { type: "piece", typeMachine: r.typeMachine, marque: r.marque, mot: r.mot, ref: r.ref };
  if (r.type === "gravite" && (r.typeMachine === null || text(r.typeMachine)) && SEVERITIES.includes(r.niveau as Gravite))
    return { type: "gravite", typeMachine: r.typeMachine, mot: r.mot, niveau: r.niveau as Gravite };
  throw bad();
}
