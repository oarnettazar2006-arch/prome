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
import {
  EXPECTED_CORRECTION,
  checkRule,
  examPartRule,
  forgetModels,
  matches,
  ruleFromDecision,
} from "./correction.ts";
import { learningCurve } from "./curve.ts";
import { MIN_CASES, Z, runExam, type ExamResult, type Measure } from "./exam.ts";
import { loadHistory, type History } from "./history.ts";
import { BASE, type Settings } from "./model.ts";
import { KNOWN_RULES, type KnownRule } from "./rules.ts";
import { EXPECTED_PARTS, examIdea, searchIdeas, type Idea, type SearchResult } from "./search.ts";

// ---------- words of the journal ----------

const round = (x: number, digits = 4) => Number(x.toFixed(digits));
/** 0.073 -> "7,3 points". */
function points(x: number, digits = 1): string {
  const v = Number((100 * x).toFixed(digits));
  return `${String(v === 0 ? 0 : v).replace(".", ",")} point${Math.abs(v) >= 2 ? "s" : ""}`;
}

/** "Écart de 7,3 points pour une barre à 5,4 points". Two decimals when one would hide who is above. */
function gapAndBar(m: Measure): string {
  const bar = Z * m.uncertainty;
  const digits = points(m.gap) === points(bar) && m.gap !== bar ? 2 : 1;
  return `Écart de ${points(m.gap, digits)} pour une barre à ${points(bar, digits)}`;
}

/** Why this verdict, in one or two sentences. */
export function reason(r: ExamResult, expected: number): string {
  const m = r.year2;
  if (!m || m.smallest < MIN_CASES) {
    const n = m?.smallest ?? 0;
    return `${n === 0 ? "Aucun cas" : n === 1 ? "1 cas seulement" : `${n} cas seulement`} sur l'année 2, il en faut ${MIN_CASES} pour conclure.`;
  }
  const gap = gapAndBar(m);
  if (r.confirmed === false)
    return `${gap} sur l'année 2. Retestée sur les trois derniers mois : l'effet a disparu (${points((r.retest as Measure).gap)}).`;
  if (r.status === "gardee") {
    const last =
      r.confirmed === null
        ? "Trop peu de cas sur les trois derniers mois pour la retester."
        : `Toujours là sur les trois derniers mois : ${points((r.retest as Measure).gap)}.`;
    return `${gap} : la règle tient. ${last}`;
  }
  if (r.status === "pas_assez_de_cas")
    return `${gap} : sous la barre, mais les ${points(expected)} attendus restent possibles. Il faut plus de cas.`;
  if (m.gap === 0 && m.uncertainty === 0) return `La règle ne change aucun résultat sur ${m.n} cas.`;
  return `${gap} : les ${points(expected)} attendus sont exclus.`;
}

function line(
  base: { id: string; source: SourceLecon; texte: string; mesure: string; regle: RegleLecon | null },
  expected: number,
  r: ExamResult,
): LeconJournal {
  const m = r.year2;
  return {
    ...base,
    statut: r.status,
    avant: m ? round(m.before) : null,
    apres: m ? round(m.after) : null,
    nbCasTestes: m?.n ?? 0,
    ecartAttendu: expected,
    incertitude: m ? round(m.uncertainty) : null,
    motif: reason(r, expected),
    retest: r.retest
      ? { avant: round(r.retest.before), apres: round(r.retest.after), nbCas: r.retest.n, confirme: r.confirmed }
      : null,
  };
}

const lowerFirst = (s: string) => s[0].toLowerCase() + s.slice(1);

// ---------- the exams ----------

const knownLine = (h: History, rule: KnownRule): LeconJournal =>
  line(
    { id: rule.id, source: "regle_connue", texte: rule.text, mesure: rule.measures, regle: null },
    rule.expected,
    runExam((w) => rule.sample(h, w), rule.expected),
  );

const FOUND = "trouvee-";
const foundLine = (idea: Idea, r: ExamResult): LeconJournal =>
  line(
    {
      id: FOUND + idea.id,
      source: "trouvee_seule",
      texte: `Regarder aussi ${lowerFirst(idea.text)}.`,
      mesure: "Pannes dont la pièce était dans les 3 pièces probables : la liste sans cette information, puis avec.",
      regle: null,
    },
    EXPECTED_PARTS,
    r,
  );

interface Memory {
  search: SearchResult;
  found: LeconJournal[];
  /** What the list of probable parts may use from now on. */
  settings: Settings;
}

/** Search on year 1, one exam on year 2 for the idea that passed. A failed idea stops the chain. */
export function buildMemory(h: History): Memory {
  const search = searchIdeas(h);
  const found: LeconJournal[] = [];
  let settings = BASE;
  for (const f of search.found) {
    const r = examIdea(h, f);
    found.push(foundLine(f.idea, r));
    if (r.status !== "gardee") break;
    settings = f.with;
  }
  return { search, found, settings };
}

let memory: Memory | null = null;
const getMemory = (): Memory => (memory ??= buildMemory(loadHistory()));

/** The settings Prome has earned. Used by every proposal. */
export const learnedSettings = (): Settings => getMemory().settings;
/** The lessons Prome found alone and kept. */
export const keptLessons = (): LeconJournal[] => getMemory().found.filter((l) => l.statut === "gardee");

// ---------- lessons from corrections ----------

const label = (ref: string) => getPart(ref)?.libelle.trim() ?? ref;
const machineText = (r: RegleLecon) =>
  r.type === "piece" ? `${r.typeMachine} ${r.marque}` : (r.typeMachine ?? "Toutes les machines");

export function ruleId(r: RegleLecon): string {
  const slug = [r.typeMachine ?? "", r.type === "piece" ? r.marque : "", r.mot, r.type === "piece" ? r.ref : r.niveau]
    .join("-")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${r.type}-${slug}`;
}

/** The line of the journal for a rule drawn from a correction. A part sits the exam, a severity never does. */
export function correctionLine(h: History, rule: RegleLecon, settings: Settings): LeconJournal {
  const id = ruleId(rule);
  if (rule.type === "gravite")
    return {
      id,
      source: "correction",
      texte: `${machineText(rule)}, si le client dit « ${rule.mot} » : gravité ${rule.niveau}.`,
      statut: "regle_humaine",
      avant: null,
      apres: null,
      nbCasTestes: null,
      mesure: "Pas de test : l'historique ne dit pas quelle gravité était juste.",
      ecartAttendu: null,
      incertitude: null,
      motif: "Décidé par une personne. Appliqué dès le prochain appel semblable, sans score.",
      retest: null,
      regle: rule,
    };
  return line(
    {
      id,
      source: "correction",
      texte: `${machineText(rule)}, si le client dit « ${rule.mot} » : proposer d'abord ${label(rule.ref)} (${rule.ref}).`,
      mesure: "Pannes de cette machine avec ce mot, dont la pièce était dans les 3 pièces probables : sans la règle, puis avec.",
      regle: rule,
    },
    EXPECTED_CORRECTION,
    examPartRule(h, rule, settings),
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
    settings === BASE
      ? []
      : keptLessons().map((l) => ({ id: l.id, texte: l.texte, statut: l.statut, appliquee: true, gravite: null }));
  const first: string[] = [];
  const seen = new Set<string>();
  for (const rule of rules.filter((r) => matches(r, machine, symptome)).reverse()) {
    const l = correctionLine(loadHistory(), rule, settings);
    if (seen.has(l.id)) continue;
    seen.add(l.id);
    const kept = l.statut === "gardee" || l.statut === "regle_humaine";
    applied.push({
      id: l.id,
      texte: l.texte,
      statut: l.statut,
      appliquee: kept,
      gravite: rule.type === "gravite" ? rule.niveau : null,
    });
    if (kept && rule.type === "piece") first.push(rule.ref);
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

function searchSummary(s: SearchResult, found: LeconJournal[]): RechercheSeule {
  const n = s.tries.length;
  const kept = found.filter((l) => l.statut === "gardee").length;
  const bar = s.bar.toFixed(1).replace(".", ",");
  const start = `Prome a fait ${n} essais sur l'année 1, avec une barre à ${bar} fois l'incertitude.`;
  const passed = s.found.length;
  let end = `${passed} idées ont passé la barre, et ${kept} l'examen de l'année 2.`;
  if (passed === 0) end = "Aucune idée ne passe la barre : il n'apprend rien de plus.";
  if (passed === 1)
    end = `Une seule idée passe la barre. Elle ${kept === 1 ? "réussit" : "rate"} ensuite l'examen de l'année 2.`;
  return {
    phrase: `${start} ${end}`,
    nbEssais: n,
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
  const learned = m.settings === BASE ? null : m.settings;
  return {
    ...learningCurve(h, learned),
    lecons: [...m.found, ...KNOWN_RULES.map((r) => knownLine(h, r))],
    recherche: searchSummary(m.search, m.found),
  };
}

let journal: ApprentissageResponse | null = null;

/**
 * GET /api/apprentissage. Computed at the first request of the server, then kept with its date.
 * The search is run again here, so that the time shown is the time of the whole computation.
 */
export function apprentissage(): ApprentissageResponse {
  if (journal) return journal;
  const { result, calcul } = timed((h) => buildJournal(h, (memory = buildMemory(h))));
  return (journal = { ...result, calcul });
}

/** POST /api/apprentissage/examen: the exam of one rule, run again from the visits. No saved result is used. */
export function examen(body: unknown): ExamenResponse {
  if (typeof body !== "object" || body === null || Array.isArray(body))
    throw new RequestError("entree_invalide", "Envoie l'identifiant d'une règle.");
  const { id, regle } = body as Record<string, unknown>;
  if (regle !== undefined && regle !== null) {
    const rule = checkRule(regle);
    const { result, calcul } = timed((h) => {
      const settings = learnedSettings();
      forgetModels(h);
      return correctionLine(h, rule, settings);
    });
    return { lecon: result, calcul };
  }
  if (typeof id !== "string" || id.length > 100)
    throw new RequestError("entree_invalide", "Envoie l'identifiant d'une règle.");
  const known = KNOWN_RULES.find((r) => r.id === id);
  if (!known && !id.startsWith(FOUND)) throw new RequestError("regle_inconnue", "Je ne connais pas cette règle.", 404);
  const { result, calcul } = timed((h) =>
    known ? knownLine(h, known) : (buildMemory(h).found.find((l) => l.id === id) ?? null),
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
    if (rule) return correctionLine(h, rule, learnedSettings());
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
      motif: "Aucune règle n'est tirée sur une personne.",
      retest: null,
      regle: null,
    };
  });
  return { lecon: result, calcul };
}
