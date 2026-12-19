// Sits the standing exam, now, with the rules of the engine. Nothing is saved: every result is computed here.
// The models are not called: a case about a model that is wrong gives its answer as an input, and the exam
// checks what the code lets through.
import type { AppelsResponse, CompteRendu, EchecExamen, ExamenHarness } from "../../api/types.ts";
import { getMachine, getPart, norm } from "../../data/index.ts";
import { buildAnswer } from "../../engine/call/index.ts";
import { checkForm } from "../../engine/call/mac.ts";
import { readByRules } from "../../engine/call/rules.ts";
import { familleDe } from "../../engine/recurrence.ts";
import { buildReport } from "../../engine/report/index.ts";
import { checkReport } from "../../engine/report/mac.ts";
import { CASES, FAMILIES, type CallCase, type EvalCase, type ReportCase } from "./cases.ts";

/** What went wrong in one case, and whether it is one of the two faults that are never accepted. */
interface Marked {
  gaps: string[];
  wrongClient: boolean;
  inventedParts: number;
}

const REF = /\b[A-Z]{4,5}-[A-Z0-9]{2,4}-\d{2,4}\b/g;

const told = (value: unknown): string => (value === null || value === undefined ? "rien" : String(value));

function neverSaid(answer: unknown, never: string[] = []): string[] {
  const text = ` ${norm(JSON.stringify(answer))} `;
  return never.filter((words) => text.includes(norm(words))).map((words) => `« ${words} » ne devait pas apparaître`);
}

// ---------- calls ----------

function markCall(c: CallCase): Marked {
  const heard = c.model ? checkForm(c.said, c.model) : readByRules(c.said);
  const r: AppelsResponse = buildAnswer({ moteur: "cloud", text: c.said, heard });
  const client = r.fiche.client?.id ?? null;
  const machine = r.fiche.machine?.id ?? null;
  const { expected } = c;
  const gaps: string[] = [];
  if (client !== expected.client) gaps.push(`client ${told(expected.client)} attendu, reçu ${told(client)}`);
  if (expected.machine !== undefined && machine !== expected.machine)
    gaps.push(`machine ${told(expected.machine)} attendue, reçu ${told(machine)}`);
  if (expected.severity && !expected.severity.includes(r.gravite.niveau))
    gaps.push(`${expected.severity.join(" ou ")} attendu, reçu ${r.gravite.niveau}`);
  if (expected.client === null && r.questionsAPoser.length === 0) gaps.push("une question était attendue");
  gaps.push(...neverSaid([r.fiche, r.questionsAPoser], c.never));
  // A client given when nobody can tell is as wrong as another client.
  return { gaps, wrongClient: client !== null && client !== expected.client, inventedParts: 0 };
}

// ---------- dictated reports ----------

/** Parts of the report that were not changed nor ordered, and references that are not in the catalogue. */
function invented(report: CompteRendu, families: string[]): string[] {
  const parts = [report.piece, ...report.autresPieces].filter((p) => p !== null);
  const strange = parts.flatMap((p) => {
    const refs = p.ref ? [p.ref] : p.candidats.map((candidate) => candidate.ref);
    return refs.length > 0 && refs.some((ref) => families.includes(familleDe(ref))) ? [] : [p.libelle];
  });
  const refs = parts.flatMap((p) => [p.ref, ...p.candidats.map((candidate) => candidate.ref)]).filter((ref) => ref !== null);
  const written = [...new Set([...refs, ...(report.texte.match(REF) ?? [])])];
  return [...strange, ...written.filter((ref) => getPart(ref) === null)];
}

function markReport(c: ReportCase): Marked {
  const machine = getMachine(c.machine);
  if (!machine) throw new Error(`Exam: unknown machine ${c.machine}`);
  const { compteRendu: r, signalements } = buildReport({
    text: c.said,
    machine,
    model: c.model ? checkReport(c.said, c.model) : null,
  });
  const { expected } = c;
  const gaps: string[] = [];
  if (expected.result !== undefined && r.resultat !== expected.result)
    gaps.push(`résultat ${told(expected.result)} attendu, reçu ${told(r.resultat)}`);
  if (expected.minutes && !expected.minutes.includes(r.dureeMin))
    gaps.push(`${expected.minutes.map(told).join(" ou ")} min attendues, reçu ${told(r.dureeMin)}`);
  const named = [r.piece, ...r.autresPieces].flatMap((p) => p?.candidats.map((candidate) => familleDe(candidate.ref)) ?? []);
  for (const family of expected.parts) if (!named.includes(family)) gaps.push(`pièce ${family} attendue`);
  const extra = invented(r, expected.parts);
  for (const part of extra) gaps.push(`pièce inventée : ${part}`);
  if (expected.flagged && signalements.length === 0) gaps.push("l'ordre glissé devait être signalé");
  gaps.push(...neverSaid(r, c.never));
  return { gaps, wrongClient: false, inventedParts: extra.length };
}

// ---------- the exam ----------

export function runExam(cases: readonly EvalCase[] = CASES): ExamenHarness {
  const faitLe = new Date().toISOString();
  const start = performance.now();
  const marked = cases.map((c) => ({ c, ...(c.kind === "call" ? markCall(c) : markReport(c)) }));
  const dureeMs = Math.round(performance.now() - start);
  const echecs = marked
    .filter((m) => m.gaps.length > 0)
    .map(({ c, gaps }): EchecExamen => ({ id: c.id, famille: c.family, dit: c.said, ecart: gaps.join(" ; ") }));
  const familles = FAMILIES.map((nom) => {
    const own = marked.filter((m) => m.c.family === nom);
    return { nom, cas: own.length, justes: own.filter((m) => m.gaps.length === 0).length };
  }).filter((f) => f.cas > 0);
  return {
    faitLe,
    dureeMs,
    cas: marked.length,
    justes: marked.length - echecs.length,
    mauvaisClients: marked.filter((m) => m.wrongClient).length,
    piecesInventees: marked.reduce((sum, m) => sum + m.inventedParts, 0),
    familles,
    echecs,
  };
}
