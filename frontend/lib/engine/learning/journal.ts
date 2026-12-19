// The memory of Prome: what it believes, what it tried, what it kept. Everything is computed here
// from the visits, nothing is read from a saved result.
// A lesson enters the memory (`learnedSettings`) only after its exam.
import { getPart } from "../../data/index.ts";
import type {
  ApprentissageResponse,
  Calcul,
  DecisionRequest,
  DecisionResponse,
  ExamenResponse,
  Fiche,
  LeconAppliquee,
  LeconJournal,
  RechercheSeule,
  RegleLecon,
  SourceLecon,
} from "../../api/types.ts";
import { RequestError } from "../errors.ts";
import { checkRule, examPartRule, forgetModels, matches, quoted, ruleFromDecision } from "./correction.ts";
import { learningCurve } from "./curve.ts";
import { rankParts } from "../parts.ts";
import { shared } from "../../shared.ts";
import { DATA_END, MIN_CASES, MIN_CHANGED, barFor, judge, runExam, type ExamResult, type Measure } from "./exam.ts";
import { loadHistory, type History } from "./history.ts";
import { BASE, isBase, type Settings } from "./model.ts";
import { KNOWN_RULES, type KnownRule } from "./rules.ts";
import { examIdea, searchIdeas, type Idea, type SearchResult } from "./search.ts";

// ---------- words of the journal ----------

const round = (x: number, digits = 4) => Number(x.toFixed(digits));
/** 0.073 -> "7,3 points". */
function points(x: number, digits = 1): string {
  const v = Number((100 * x).toFixed(digits));
  return `${String(v === 0 ? 0 : v).replace(".", ",")} point${Math.abs(v) >= 2 ? "s" : ""}`;
}

/** 0.0121 -> "1 point", 0 -> "zéro". Enough for a rejected rule. */
function whole(x: number): string {
  const v = Math.round(100 * x);
  return v === 0 ? "zéro" : `${v} point${Math.abs(v) >= 2 ? "s" : ""}`;
}
const percent = (x: number) => `${Math.round(100 * x)} %`;

/** "Écart de 7,3 points pour une barre à 5,4 points". Two decimals when one would hide who is above. */
function gapAndBar(r: ExamResult, m: Measure): string {
  const bar = r.bar * m.uncertainty;
  const digits = points(m.gap) === points(bar) && m.gap !== bar ? 2 : 1;
  return `Écart de ${points(m.gap, digits)} pour une barre à ${points(bar, digits)}`;
}

/** What the last three months alone allow to say about a kept rule. They belong to year 2. */
function lastMonths(r: ExamResult): string {
  if (!r.retest || r.retest.smallest < MIN_CASES) return "Trop peu de cas sur les trois derniers mois pour les regarder seuls.";
  if (r.confirmed) return `Les trois derniers mois seuls passent aussi la barre : ${points(r.retest.gap)}.`;
  return "L'écart reste positif sur les trois derniers mois, période trop courte pour conclure seule.";
}

/** Why this verdict, in one or two sentences. */
export function reason(r: ExamResult): string {
  const m = r.year2;
  const announced = `les ${points(r.expected)} annoncés`;
  if (!m || m.smallest < MIN_CASES) {
    const n = m?.smallest ?? 0;
    return `${n === 0 ? "Aucun cas" : n === 1 ? "1 cas seulement" : `${n} cas seulement`} sur l'année 2, il en faut ${MIN_CASES} pour conclure.`;
  }
  if (r.status === "gardee") return `${gapAndBar(r, m)}. ${lastMonths(r)}`;
  if (r.status === "rejetee") {
    if (m.gap === 0 && m.uncertainty === 0) return `La règle ne change aucun résultat sur ${m.n} cas.`;
    const gap = whole(m.gap) === "zéro" ? "Aucun écart sur l'année" : `${whole(m.gap)} d'écart sur l'année`;
    const excluded = `L${announced.slice(1)} sont exclus.`;
    if (!r.retest || r.retest.smallest < MIN_CASES) return `${gap}. ${excluded}`;
    const last = `${whole(r.retest.gap)} sur les trois derniers mois`;
    return Math.round(100 * r.retest.gap) <= 0
      ? `${gap}, ${last}. ${excluded}`
      : `${gap}. ${excluded} Il y a ${last}, période trop courte pour conclure seule.`;
  }
  if (judge(m, r.expected, r.bar) === "gardee")
    return `${gapAndBar(r, m)}, mais l'écart est négatif sur les trois derniers mois (${(r.retest as Measure).n} cas). Il faut plus de cas.`;
  if (m.gap <= r.bar * m.uncertainty)
    return `${gapAndBar(r, m)} : sous la barre, mais ${announced} restent possibles. Il faut plus de cas.`;
  if (m.gap < r.expected) return `${gapAndBar(r, m)}, mais sous ${announced}. Il faut plus de cas.`;
  return `La proposition ne change que dans ${m.changed} cas sur ${m.n}, il en faut ${MIN_CHANGED} pour conclure.`;
}

function line(
  base: { id: string; source: SourceLecon; texte: string; mesure: string; regle: RegleLecon | null; limite: string | null },
  r: ExamResult,
  motif = reason(r),
): LeconJournal {
  const m = r.year2;
  return {
    ...base,
    statut: r.status,
    avant: m ? round(m.before) : null,
    apres: m ? round(m.after) : null,
    nbCasTestes: m?.n ?? 0,
    ecartAttendu: r.expected,
    incertitude: m ? round(m.uncertainty) : null,
    barre: m ? round(r.bar * m.uncertainty) : null,
    motif,
    retest: r.retest
      ? {
          avant: round(r.retest.before),
          apres: round(r.retest.after),
          incertitude: round(r.retest.uncertainty),
          nbCas: r.retest.n,
          confirme: r.confirmed,
        }
      : null,
  };
}

const lowerFirst = (s: string) => s[0].toLowerCase() + s.slice(1);

// ---------- the exams ----------

/** Times year 2 is read for the five rules people believe in. */
const KNOWN_TRIES = KNOWN_RULES.reduce((n, r) => n + r.tries, 0);

const knownLine = (h: History, rule: KnownRule, bar: number): LeconJournal =>
  line(
    {
      id: rule.id,
      source: "regle_connue",
      texte: rule.text,
      mesure: rule.measures,
      regle: null,
      limite: rule.limit?.(h) ?? null,
    },
    runExam((w) => rule.sample(h, w), rule.expected, bar),
  );

const FOUND = "trouvee-";

function foundLine(idea: Idea, compared: number, r: ExamResult): LeconJournal {
  const m = r.year2 as Measure;
  const story =
    `${compared} idées comparées sur la première année, une gardée : regarder aussi ${lowerFirst(idea.text)}. ` +
    `Vérifiée sur la deuxième année : ${percent(m.before)} puis ${percent(m.after)}.`;
  return line(
    {
      id: FOUND + idea.id,
      source: "trouvee_seule",
      texte: `Regarder aussi ${lowerFirst(idea.text)}.`,
      mesure:
        "Pannes dont la pièce était dans les 3 pièces probables, sur le même type d'appareil : la liste sans cette information, puis avec.",
      regle: null,
      limite: idea.limit ?? null,
    },
    r,
    r.status === "gardee" ? `${story} ${lastMonths(r)}` : reason(r),
  );
}

interface Memory {
  search: SearchResult;
  found: LeconJournal[];
  /** What the list of probable parts may use from now on. */
  settings: Settings;
  /** The bar of every rule tested on year 2: the known ones, and the ideas Prome sends there. */
  bar: number;
  /** One more test on year 2, so a little higher. */
  correctionBar: number;
}

/** Search on year 1, one exam on year 2 for the idea that passed. A failed idea stops the chain. */
export function buildMemory(h: History): Memory {
  const search = searchIdeas(h);
  // Every reading of year 2 counts: the same bar for the known rules and for the ideas of Prome.
  const tries = KNOWN_TRIES + search.found.length;
  const bar = barFor(tries);
  const found: LeconJournal[] = [];
  let settings = BASE;
  for (const f of search.found) {
    const r = examIdea(h, f, bar);
    found.push(foundLine(f.idea, ideasCompared(search), r));
    if (r.status !== "gardee") break;
    settings = f.with;
  }
  return { search, found, settings, bar, correctionBar: barFor(tries + 1) };
}

const kept = shared("learning", () => ({
  memory: null as Memory | null,
  journal: null as ApprentissageResponse | null,
}));
const getMemory = (): Memory => (kept.memory ??= buildMemory(loadHistory()));

/** The settings Prome has earned. Used by every proposal. */
export const learnedSettings = (): Settings => getMemory().settings;
/** The lessons Prome found alone and kept. */
export const keptLessons = (): LeconJournal[] => getMemory().found.filter((l) => l.statut === "gardee");

// ---------- lessons from corrections ----------

const label = (ref: string) => getPart(ref)?.libelle.trim() ?? ref;
const machineText = (r: RegleLecon) =>
  r.type === "piece" ? `${r.typeMachine} ${r.marque}` : (r.typeMachine ?? "Toutes les machines");

export function ruleId(r: RegleLecon): string {
  const slug = [r.typeMachine ?? "", r.type === "piece" ? r.marque : "", ...r.mots, r.type === "piece" ? r.ref : r.niveau]
    .join("-")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${r.type}-${slug}`;
}

/** The line of the journal for a rule drawn from a correction. A part sits the exam, a severity never does. */
export function correctionLine(h: History, rule: RegleLecon, settings: Settings, bar: number): LeconJournal {
  const id = ruleId(rule);
  if (rule.type === "gravite")
    return {
      id,
      source: "correction",
      texte: `${machineText(rule)}, si le client dit ${quoted(rule.mots)} : gravité ${rule.niveau}.`,
      statut: "regle_humaine",
      avant: null,
      apres: null,
      nbCasTestes: null,
      mesure: "Pas de test : l'historique ne dit pas quelle gravité était juste.",
      ecartAttendu: null,
      incertitude: null,
      barre: null,
      motif: "Décidé par une personne, sans score.",
      retest: null,
      regle: rule,
      limite: null,
    };
  return line(
    {
      id,
      source: "correction",
      texte: `${machineText(rule)}, si le client dit ${quoted(rule.mots)} : proposer d'abord ${label(rule.ref)} (${rule.ref}).`,
      mesure: "Pannes de cette machine avec ces mots, dont la pièce était dans les 3 pièces probables : sans la règle, puis avec.",
      regle: rule,
      limite: null,
    },
    examPartRule(h, rule, settings, bar),
  );
}

/**
 * The lessons that speak about this call. A corrected part only counts if it passes the exam again now:
 * the verdict written in the request is never read. `first`: the parts to put first, latest correction first.
 */
export function lessonsFor(
  machine: { type: string | null; marque: string | null },
  symptome: string | null,
  rules: RegleLecon[],
  settings: Settings,
): { applied: LeconAppliquee[]; first: string[] } {
  const applied: LeconAppliquee[] =
    isBase(settings)
      ? []
      : keptLessons().map((l) => ({ id: l.id, texte: l.texte, statut: l.statut, appliquee: true, gravite: null }));
  const first: string[] = [];
  const seen = new Set<string>();
  for (const rule of rules.filter((r) => matches(r, machine, symptome)).reverse()) {
    if (seen.has(ruleId(rule))) continue;
    seen.add(ruleId(rule));
    const l = correctionLine(loadHistory(), rule, settings, getMemory().correctionBar);
    // A severity is not part of this proposal: it is passed on, not applied here.
    const changesTheList = rule.type === "piece" && l.statut === "gardee";
    applied.push({
      id: l.id,
      texte: l.texte,
      statut: l.statut,
      appliquee: changesTheList,
      gravite: rule.type === "gravite" ? rule.niveau : null,
    });
    if (changesTheList) first.push(rule.ref);
  }
  return { applied, first };
}

// ---------- what the routes return ----------

/** Runs `work` and says how long it took, data reading included. */
function timed<T>(work: (h: History) => T): { result: T; calcul: Calcul } {
  const start = performance.now();
  const h = loadHistory();
  const result = work(h);
  return {
    result,
    calcul: {
      faitLe: new Date().toISOString(),
      dureeMs: Math.round(performance.now() - start),
      visitesLues: h.rowsRead,
    },
  };
}

/** Different ideas, not tries: an idea is tried again on top of one that was kept. */
const ideasCompared = (s: SearchResult) => new Set(s.tries.map((t) => t.idea.id)).size;

function searchSummary(s: SearchResult, found: LeconJournal[]): RechercheSeule {
  const start = `${ideasCompared(s)} idées comparées sur la première année`;
  const exam = found.map((l) => `${l.texte} ${l.statut === "gardee" ? "Vérifiée" : "Refusée"} sur la deuxième année.`);
  return {
    phrase:
      found.length === 0
        ? `${start}, aucune gardée : Prome n'apprend rien de plus.`
        : `${start}, ${found.length === 1 ? "une retenue" : `${found.length} retenues`}. ${exam.join(" ")}`,
    nbEssais: s.tries.length,
    barre: round(s.bar, 2),
    casAppris: s.learnedCases,
    casCompares: s.comparedCases,
    idees: s.tries.map((t) => ({
      id: t.idea.id,
      texte: t.idea.text,
      tour: t.round,
      ecart: round(t.gap),
      incertitude: round(t.uncertainty),
      retenue: t.chosen,
    })),
  };
}

/** The whole journal, computed from the visits. */
export function buildJournal(h: History, m: Memory): Omit<ApprentissageResponse, "calcul"> {
  const learned = isBase(m.settings) ? null : m.settings;
  return {
    ...learningCurve(h, learned),
    lecons: [...m.found, ...KNOWN_RULES.map((r) => knownLine(h, r, m.bar))],
    recherche: searchSummary(m.search, m.found),
  };
}

/**
 * GET /api/apprentissage. Computed at the first request of the server, then kept with its date.
 * The search is run again here, so that the time shown is the time of the whole computation.
 */
export function apprentissage(): ApprentissageResponse {
  if (kept.journal) return kept.journal;
  const { result, calcul } = timed((h) => buildJournal(h, (kept.memory = buildMemory(h))));
  return (kept.journal = { ...result, calcul });
}

/**
 * Called once when a server starts (instrumentation.ts), so that the first visitor does not wait for
 * the reading of the files and the search. It is the same computation, only earlier: nothing is saved.
 */
export function prepare(): void {
  apprentissage();
  // Also what every proposal of the day reads: the cases of the two sites, with the lessons kept.
  rankParts({ type: "", marque: "", symptome: null, before: DATA_END, settings: learnedSettings() });
}

/** POST /api/apprentissage/examen: the exam of one rule, run again from the visits. No saved result is used. */
export function examen(body: unknown): ExamenResponse {
  if (typeof body !== "object" || body === null || Array.isArray(body))
    throw new RequestError("entree_invalide", "Envoie l'identifiant d'une règle.");
  const { id, regle } = body as Record<string, unknown>;
  if (regle !== undefined && regle !== null) {
    const rule = checkRule(regle);
    const { result, calcul } = timed((h) => {
      const { settings, correctionBar } = getMemory();
      forgetModels(h);
      return correctionLine(h, rule, settings, correctionBar);
    });
    return { lecon: result, calcul };
  }
  if (typeof id !== "string" || id.length > 100)
    throw new RequestError("entree_invalide", "Envoie l'identifiant d'une règle.");
  const known = KNOWN_RULES.find((r) => r.id === id);
  if (!known && !id.startsWith(FOUND)) throw new RequestError("regle_inconnue", "Je ne connais pas cette règle.", 404);
  const { result, calcul } = timed((h) =>
    known ? knownLine(h, known, getMemory().bar) : (buildMemory(h).found.find((l) => l.id === id) ?? null),
  );
  if (!result) throw new RequestError("regle_inconnue", "Je ne connais pas cette règle.", 404);
  return { lecon: result, calcul };
}

// ---------- POST /api/decisions ----------

function text(v: unknown, field: string, max: number): string {
  if (typeof v !== "string") throw new RequestError("entree_invalide", `Le champ « ${field} » doit être un texte.`);
  if (v.length > max) throw new RequestError("entree_trop_longue", `Le champ « ${field} » dépasse ${max} caractères.`, 413);
  return v.trim();
}

/** `checkFiche`: the same check as the proposals. */
export function checkDecision(body: unknown, checkFiche: (f: unknown) => Fiche): DecisionRequest {
  if (typeof body !== "object" || body === null || Array.isArray(body))
    throw new RequestError("entree_invalide", "Envoie un objet JSON avec la décision.");
  const b = body as Record<string, unknown>;
  if (b.champ !== "gravite" && b.champ !== "piece" && b.champ !== "technicien")
    throw new RequestError("entree_invalide", "Le champ corrigé doit être gravite, piece ou technicien.");
  const d: DecisionRequest = {
    champ: b.champ,
    propose: text(b.propose ?? "", "propose", 200),
    decide: text(b.decide, "decide", 200),
    raison: text(b.raison ?? "", "raison", 500),
    fiche: checkFiche(b.fiche),
  };
  if (d.decide === "") throw new RequestError("entree_invalide", "Il manque la décision.");
  if (d.decide === d.propose) throw new RequestError("rien_a_apprendre", "La proposition est acceptée : rien à corriger.");
  return d;
}

export function decide(d: DecisionRequest): DecisionResponse {
  const { result, calcul } = timed((h): LeconJournal => {
    const rule = ruleFromDecision(h, d);
    if (rule) return correctionLine(h, rule, getMemory().settings, getMemory().correctionBar);
    return {
      id: "technicien-note",
      source: "correction",
      texte: "Choix du planning noté pour cette visite.",
      statut: "regle_humaine",
      avant: null,
      apres: null,
      nbCasTestes: null,
      mesure: "Pas de test : Prome ne note jamais une personne.",
      ecartAttendu: null,
      incertitude: null,
      barre: null,
      motif: "Aucune règle n'est tirée sur une personne.",
      retest: null,
      regle: null,
      limite: null,
    };
  });
  return { lecon: result, calcul };
}
