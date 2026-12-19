// A human corrects a proposal: Prome draws one candidate rule from it.
// - A part becomes a rule (machine type, brand, words of the client, part) and sits the exam.
// - A severity becomes a human rule: never scored, because the history has no right answer for it.
// - A technician: the choice is noted, and no rule is drawn about a person.
// The text of the call and the reason given are data: they are only cut into words, never obeyed.
import { getMachine, getPart } from "../../data/index.ts";
import type {
  DecisionRequest,
  Fiche,
  Gravite,
  GraviteProposee,
  RegleGravite,
  RegleLecon,
  RegleMotPiece,
} from "../../api/types.ts";
import { RequestError } from "../errors.ts";
import { allMachines } from "../parts.ts";
import { YEAR2_START, runExam, type ExamResult, type Window } from "./exam.ts";
import { cut, type History, parisBreakdowns } from "./history.ts";
import { learn, symptomWords, type PartCase, type PartModel, type Settings } from "./model.ts";

/**
 * Gap expected from a corrected part, said before the test: 10 points. The rule only touches the
 * calls with its words, so it must help at least one of them in ten.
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

// ---------- the words of the rule ----------

/**
 * A word heard in more than a quarter of the calls about a machine type names the machine or the
 * business, not the fault. Measured: names are above 28 % ("frigo", "plonge"), faults under 22 %.
 */
const TOO_COMMON = 0.25;
/** True of almost any call: alone, they say nothing about the fault. */
const EMPTY_WORDS = new Set([
  "fait", "faire", "encore", "toujours", "etre", "merci", "panne", "probleme", "marche", "fonctionne", "urgent",
  "machine", "appareil", "materiel",
]);
/** Words kept together when none is precise enough alone. */
const MAX_WORDS = 4;

/** "glacon" and "glacons" are the same name. */
const sameName = (a: string, b: string) => a === b || a + "s" === b || a === b + "s";

const says = (words: string[], symptome: string | null): boolean => {
  const said = symptomWords(symptome);
  return words.every((w) => said.includes(w));
};

/**
 * The possible conditions of a rule: each precise word of the client, or all the words that are left
 * taken together when each is too common ("fait" and "glace"). Empty when the client only named the machine.
 * `calls`: the past calls about this machine type.
 */
function conditions(calls: PartCase[], type: string | null, symptome: string | null): string[][] {
  const names = symptomWords(type ?? [...new Set(calls.map((c) => c.type))].join(" "));
  const left = symptomWords(symptome).filter((w) => w !== "machine" && !names.some((n) => sameName(n, w)));
  const precise = (words: string[]) =>
    calls.filter((c) => says(words, c.symptome)).length <= TOO_COMMON * calls.length;
  const alone = left.filter((w) => !EMPTY_WORDS.has(w) && precise([w]));
  if (alone.length > 0) return alone.map((w) => [w]);
  const together = left.slice(0, MAX_WORDS);
  return together.length > 1 && together.some((w) => !EMPTY_WORDS.has(w)) && precise(together) ? [together] : [];
}

const callsOf = (h: History, type: string | null) => h.cases.filter((c) => !c.retour && (type === null || c.type === type));

/**
 * The words most tied to this part on year 1. Year 2 is not read.
 * A part never seen with any of them: the ones heard most often.
 */
export function wordsForPart(past: History, type: string, marque: string, ref: string, symptome: string | null): string[] | null {
  const group = parisBreakdowns(past).filter((c) => c.type === type && c.marque === marque);
  let best: { words: string[]; score: number; n: number } | null = null;
  for (const words of conditions(callsOf(past, type), type, symptome)) {
    const seen = group.filter((c) => says(words, c.symptome));
    // Divided by 5 more cases than seen: a word heard twice cannot win by luck.
    const score = seen.filter((c) => c.ref === ref).length / (seen.length + WORD_CASES);
    if (!best || score > best.score || (score === best.score && seen.length > best.n)) best = { words, score, n: seen.length };
  }
  return best?.words ?? null;
}

/** The most specific words already heard a few times for this machine type. */
function wordsForSeverity(h: History, type: string | null, symptome: string | null): string[] | null {
  const calls = callsOf(h, type);
  let best: { words: string[]; n: number } | null = null;
  for (const words of conditions(calls, type, symptome)) {
    const n = calls.filter((c) => says(words, c.symptome)).length;
    if (!best || (n >= WORD_CASES && (best.n < WORD_CASES || n < best.n))) best = { words, n };
  }
  return best?.words ?? null;
}

// ---------- the exam of a corrected part ----------

const concerns = (r: RegleMotPiece, type: string | null, marque: string | null, symptome: string | null) =>
  r.typeMachine === type && r.marque === marque && says(r.mots, symptome);

/** The corrected part goes first, the others follow. */
export function withRule(list: string[], ref: string): string[] {
  return [ref, ...list.filter((x) => x !== ref)].slice(0, 3);
}

/**
 * `settings`: what Prome already uses today. The correction must beat the current list, not an old one.
 * `bar`: one more test on year 2, so a little higher than for the rules of the journal.
 */
export function examPartRule(h: History, rule: RegleMotPiece, settings: Settings, bar: number): ExamResult {
  const all = parisBreakdowns(h).filter((c) => concerns(rule, c.type, c.marque, c.symptome));
  return runExam(
    (w: Window) => {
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
    },
    EXPECTED_CORRECTION,
    bar,
  );
}

// ---------- from a decision to a rule ----------

const SEVERITIES: Gravite[] = ["P1", "P2", "P3"];

function machineOf(fiche: Fiche): { type: string | null; marque: string | null } {
  const known = fiche.machine ? getMachine(fiche.machine.id) : null;
  return { type: known?.type ?? null, marque: known?.marque ?? null };
}

/** Why no rule can be drawn from these words. */
function noWords(symptome: string | null): RequestError {
  return symptomWords(symptome).length === 0
    ? new RequestError("symptome_manquant", "Il faut les mots du client pour en tirer une règle.")
    : new RequestError("mots_trop_courants", "Ces mots vont avec presque tous les appels. Ajoute ce que le client a vu ou entendu.");
}

/** The candidate rule of a correction, or null for a technician. Throws a RequestError when it cannot be drawn. */
export function ruleFromDecision(h: History, d: DecisionRequest): RegleLecon | null {
  if (d.champ === "technicien") return null;
  const { type, marque } = machineOf(d.fiche);
  if (d.champ === "gravite") {
    if (!SEVERITIES.includes(d.decide as Gravite))
      throw new RequestError("gravite_invalide", "La gravité doit être P1, P2 ou P3.");
    const mots = wordsForSeverity(h, type, d.fiche.symptome);
    if (!mots) throw noWords(d.fiche.symptome);
    return { type: "gravite", typeMachine: type, mots, niveau: d.decide as Gravite };
  }
  if (!h.exists(d.decide)) throw new RequestError("piece_inconnue", "Cette pièce n'est pas dans le catalogue.");
  if (!type || !marque)
    throw new RequestError("machine_inconnue", "Il faut une machine connue pour tester cette correction.");
  const mots = wordsForPart(cut(h, YEAR2_START), type, marque, d.decide, d.fiche.symptome);
  if (!mots) throw noWords(d.fiche.symptome);
  return { type: "piece", typeMachine: type, marque, mots, ref: d.decide };
}

// ---------- applying the rules ----------

/** Does this rule speak about this call? */
export function matches(rule: RegleLecon, machine: { type: string | null; marque: string | null }, symptome: string | null): boolean {
  if (rule.type === "piece") return concerns(rule, machine.type, machine.marque, symptome);
  return (rule.typeMachine === null || rule.typeMachine === machine.type) && says(rule.mots, symptome);
}

/** A call as the severity rules see it. `type`: the machine type, known or only heard. */
interface Call {
  type: string | null;
  symptom: string | null;
}

/** The severity a person asked for on calls like this one, or null. The last rule wins. */
export function humanSeverity(call: Call, rules: RegleLecon[]): RegleGravite | null {
  let found: RegleGravite | null = null;
  for (const r of rules) if (r.type === "gravite" && matches(r, { type: call.type, marque: null }, call.symptom)) found = r;
  return found;
}

/** Start of the reason given by severity.ts for gas, fire or electricity. */
const DANGER = "Danger";

/**
 * The proposal of severity.ts, then the word of a person. A person decides, with no score, and the reason says so.
 * One limit: a rule written for a quiet call never lowers a call that speaks of gas, fire or electricity.
 */
export function withHumanSeverity(proposed: GraviteProposee, call: Call, rules: RegleLecon[]): GraviteProposee {
  const rule = humanSeverity(call, rules);
  if (!rule) return proposed;
  if (rule.niveau !== "P1" && proposed.raisons.some((r) => r.startsWith(DANGER))) return proposed;
  const order = `Consigne humaine, sans score : ${rule.niveau} si le client dit ${quoted(rule.mots)}`;
  const instead = rule.niveau === proposed.niveau ? "" : `. Prome proposait ${proposed.niveau}`;
  return { niveau: rule.niveau, raisons: [order + instead, ...proposed.raisons] };
}

/** "« fait » et « glace »" */
export const quoted = (words: string[]) => words.map((w) => `« ${w} »`).join(" et ");

let names: { types: Set<string | null>; brands: Set<string | null> } | null = null;
const knownNames = () =>
  (names ??= {
    types: new Set(allMachines().map((m) => m.type)),
    brands: new Set(allMachines().map((m) => m.marque)),
  });

const MAX_LESSONS = 50;

/**
 * The rules inside the `lecons` of a request. Only `regle` is read: a line of the journal without a rule is skipped.
 * Shared by `POST /api/propositions` and `POST /api/appels`.
 */
export function checkLessons(v: unknown): RegleLecon[] {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v) || v.length > MAX_LESSONS)
    throw new RequestError("entree_invalide", `Les leçons doivent être une liste de ${MAX_LESSONS} au plus.`);
  return v
    .map((l) => (l as Record<string, unknown> | null)?.regle)
    .filter((r) => r !== undefined && r !== null)
    .map(checkRule);
}

/**
 * Checks a rule that comes back from the browser. Its verdict is never trusted: the exam is run again.
 * Types and brands must exist in the dataset, so no free text comes back in an answer.
 */
export function checkRule(v: unknown): RegleLecon {
  const bad = () => new RequestError("entree_invalide", "Une leçon est mal formée.");
  if (typeof v !== "object" || v === null) throw bad();
  const r = v as Record<string, unknown>;
  const mots = r.mots;
  if (!Array.isArray(mots) || mots.length === 0 || mots.length > MAX_WORDS) throw bad();
  if (!mots.every((m): m is string => typeof m === "string" && /^[a-z]{4,40}$/.test(m))) throw bad();
  const type = typeof r.typeMachine === "string" && knownNames().types.has(r.typeMachine) ? r.typeMachine : null;
  if (r.type === "piece") {
    if (!type || typeof r.marque !== "string" || !knownNames().brands.has(r.marque)) throw bad();
    if (typeof r.ref !== "string" || !getPart(r.ref)) throw bad();
    return { type: "piece", typeMachine: type, marque: r.marque, mots, ref: r.ref };
  }
  if (r.type !== "gravite" || (r.typeMachine !== null && !type) || !SEVERITIES.includes(r.niveau as Gravite)) throw bad();
  return { type: "gravite", typeMachine: type, mots, niveau: r.niveau as Gravite };
}
