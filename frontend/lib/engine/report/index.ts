// One dictation, three readers: the local model of the Mac, then Claude when the Mac does not answer, then rules.
// The report is never saved here: the technician validates it first (`statut: "a_valider"`).
import { getMachine, getVisitsOfMachine } from "../../data/index.ts";
import type { Machine } from "../../data/index.ts";
import type { CompteRendu, CompteRenduPiece, ComptesRendusResponse, Etape, Refus } from "../../api/types.ts";
import { refusal } from "../../harness/refusals.ts";
import { CallError } from "../call/errors.ts";
import { placeOf, transcribeOnMac } from "../call/mac.ts";
import { askModels } from "../readers.ts";
import { EXPORT_DAY } from "../severity.ts";
import { familleDe, pieceRepetee, refsChangees } from "../recurrence.ts";
import { durationSaid, durationsSaid, sayDuration } from "./duration.ts";
import { ReportError } from "./errors.ts";
import { readByClaude } from "./claude.ts";
import { readByMac, type ModelReport } from "./mac.ts";
import { groupsSaid, refSaid, resolvePiece } from "./pieces.ts";
import { SAYS, causeSaid, clauses, isAction, missingSaid, resultSaid, withoutNegated, withoutOrders, writeText } from "./rules.ts";

export const MAX_TEXT = 2000;

const round = (ms: number): number => Math.round(ms * 100) / 100;

const ASK_RESULT = "Est-ce réglé, ou faut-il revenir ?";
const ASK_ORDER = "Quelle pièce faut-il commander ?";
const ASK_CAUSE = "Tu as trouvé la cause ?";
const ASK_DURATION = "Combien de temps sur place ?";

/** Families of part changed at least twice in the last 12 months on this machine (the same rule as the brief). */
function repeatedFamily(machineId: string): string | null {
  const changes = getVisitsOfMachine(machineId).flatMap((v) =>
    v.date ? [...new Set(refsChangees(v).map(familleDe))].map((famille) => ({ famille, date: v.date! })) : [],
  );
  return pieceRepetee(changes, EXPORT_DAY)?.famille ?? null;
}

/** Parts said in the clauses where something is changed, put or ordered. A part only mentioned counts for nothing. */
function piecesOf(clean: string, machine: Machine, toOrder: boolean): CompteRenduPiece[] {
  const said = refSaid(clean);
  // A part that was not changed (« pas changé la pompe ») never counts.
  const done = withoutNegated(clean).text;
  const groups: string[][] = [];
  const add = (text: string) => {
    for (const g of groupsSaid(text)) if (!groups.some((x) => x.join() === g.join())) groups.push(g);
  };
  for (const clause of clauses(done)) if (isAction(clause)) add(clause);
  // « Je n'avais pas le joint, il est à commander »: the missing part is the one to order.
  if (toOrder) add(missingSaid(clean));
  // « Il me faut une électrovanne, je ne l'ai pas, je la commande » : the part and the verb are in two pieces.
  if (toOrder && groups.length === 0) add(done);
  const pieces: CompteRenduPiece[] = [];
  for (const group of groups) {
    const found = group.map((f) => resolvePiece(f, machine, said)).filter((p): p is CompteRenduPiece => p !== null);
    if (found.length === 0) continue;
    // « Le ventilateur » stands for two families: both are listed, none is chosen.
    if (found.length === 1) pieces.push(found[0]);
    else
      pieces.push({
        ref: null,
        libelle: found.map((p) => p.libelle).join(" ou "),
        certitude: "a_confirmer",
        // The best of each family first, then the next ones.
        candidats: [...found.map((p) => p.candidats[0]), ...found.flatMap((p) => p.candidats.slice(1))].slice(0, 3),
      });
  }
  return pieces;
}

function oneQuestion(r: Omit<CompteRendu, "questionsAPoser" | "texte">, machineId: string, text: string): string[] {
  if (r.resultat === null) return [ASK_RESULT];
  if (r.resultat === "piece_a_commander" && r.piece === null) return [ASK_ORDER];
  const families = [r.piece, ...r.autresPieces].filter((p): p is CompteRenduPiece => p !== null).map((p) => familleDe(p.candidats[0]?.ref ?? ""));
  const repeated = repeatedFamily(machineId);
  if (r.cause === null && repeated && families.includes(repeated)) return [ASK_CAUSE];
  const unsure = [r.piece, ...r.autresPieces].find((p) => p?.certitude === "a_confirmer");
  if (unsure) return [`Quelle référence : ${unsure.candidats.map((c) => c.ref).join(" ou ")} ?`];
  if (r.dureeMin === null) return [durationsSaid(text).length > 1 ? "Combien de temps au total sur place ?" : ASK_DURATION];
  return [];
}

export interface ReportInput {
  text: string;
  machine: Machine;
  /** The reader that ran, to be told in the answer. */
  byMac: boolean;
  model: ModelReport | null;
}

/** The report of a dictation. Same code for both readers: the model only adds what the rules can check. */
export function buildReport({ text, machine, model }: Pick<ReportInput, "text" | "machine" | "model">): {
  compteRendu: CompteRendu;
  signalements: string[];
  /** Only when a model read the dictation. */
  refus?: Refus[];
} {
  const { clean, orders } = withoutOrders(text);
  // The model only breaks a tie or fills a gap: when the words point to one result, the rules have the last word.
  const resultat = resultSaid(clean) ?? model?.resultat ?? null;
  const [first, ...others] = piecesOf(clean, machine, resultat === "piece_a_commander");
  const dureeMin = durationSaid(clean);
  const cause = causeSaid(clean) ?? model?.cause ?? null;
  const fields = { resultat, piece: first ?? null, autresPieces: others, dureeMin, cause };
  const written = writeText({
    resultat,
    pieces: [first, ...others].filter((p): p is CompteRenduPiece => p !== undefined).map((p) => ({ libelle: p.libelle, ref: p.ref })),
    cause,
    dureeText: dureeMin === null ? null : sayDuration(dureeMin),
  });
  // The sentence of the model is used only if it says the same result and every word of it was said.
  // Never when something was denied (« pas changé la pompe »): the model could write it back as done.
  const sameResult = model?.resultat === resultat;
  const denied = withoutNegated(clean).removed;
  const refus = [...(model?.refused ?? [])];
  if (model?.resultat && !sameResult) refus.push(refusal("resultat", SAYS[model.resultat], "La dictée dit un autre résultat."));
  if (model?.texte && !(sameResult && !denied))
    refus.push(
      refusal("texte", model.texte, sameResult ? "La dictée contient une négation : Prome écrit la phrase avec ses règles." : "Cette phrase ne va pas avec le résultat retenu."),
    );
  return {
    compteRendu: {
      ...fields,
      texte: model?.texte && sameResult && !denied ? model.texte : written,
      questionsAPoser: oneQuestion(fields, machine.id, clean),
    },
    signalements: orders.length > 0 ? ["Une consigne glissée dans la dictée a été ignorée."] : [],
    ...(model && { refus }),
  };
}

async function reportOf(text: string, machine: Machine, transcribedOnMac: boolean, etapes: Etape[]): Promise<ComptesRendusResponse> {
  const dictated = withoutOrders(text).clean || text;
  const models = { mac: readByMac, claude: readByClaude };
  const { answer: model, reader, askedClaude } = await askModels(dictated, models, "Compte rendu", etapes);
  const rulesStart = performance.now();
  const { compteRendu, signalements, refus } = buildReport({ text, machine, model });
  etapes.push({
    source: model ? "Pièces" : "Compte rendu",
    detail: model ? "Pièce, durée et vérifications par des règles" : "Règles, sans modèle",
    lignes: null,
    dureeMs: round(performance.now() - rulesStart),
  });
  const moteur = await placeOf({ reader, askedClaude, transcribedOnMac });
  return {
    moteur,
    moteurDetail: reader,
    statut: "a_valider",
    machineId: machine.id,
    transcription: text,
    compteRendu,
    signalements,
    ...(refus && { refus }),
    etapes,
  };
}

function machineOf(machineId: unknown): Machine {
  if (typeof machineId !== "string" || !/^[A-Za-z0-9-]{3,40}$/.test(machineId)) throw new ReportError("identifiant_invalide");
  const machine = getMachine(machineId);
  if (!machine) throw new ReportError("machine_inconnue");
  return machine;
}

export async function reportFromText(input: string, machineId: unknown): Promise<ComptesRendusResponse> {
  const machine = machineOf(machineId);
  const text = input.replace(/\s+/g, " ").trim();
  if (text.length > MAX_TEXT) throw new CallError("texte_trop_long");
  if (text === "") throw new CallError("texte_vide");
  return reportOf(text, machine, false, []);
}

export async function reportFromAudio(audio: Uint8Array<ArrayBuffer>, machineId: unknown): Promise<ComptesRendusResponse> {
  const machine = machineOf(machineId);
  if (audio.length === 0) throw new CallError("audio_illisible");
  const start = performance.now();
  const heard = await transcribeOnMac(audio);
  const etape: Etape = {
    source: "Transcription",
    detail: `${Math.round(heard.seconds)} s de voix, sur le Mac`,
    lignes: null,
    dureeMs: round(performance.now() - start),
  };
  return reportOf(heard.text, machine, true, [etape]);
}
