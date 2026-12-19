// One call, three readers: the models of the Mac, then Claude when the Mac does not answer, then plain rules.
// Nothing is ever read from a recorded answer.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getClient, getContractOfClient, getMachine, getMachinesOfClient, getVisitsOfMachine, norm } from "../../data/index.ts";
import type { Client, Machine } from "../../data/index.ts";
import type { AppelsResponse, ContratEchu, Etape, Moteur, MoteurDetail, RegleLecon } from "../../api/types.ts";
import { refusedInCall } from "../../harness/refusals.ts";
import { withHumanSeverity } from "../learning/correction.ts";
import { askModels } from "../readers.ts";
import { EXPORT_DAY, proposeSeverity, recentVisits } from "../severity.ts";
import { readByClaude } from "./claude.ts";
import { CallError } from "./errors.ts";
import { placeOf, readByMac, transcribeOnMac } from "./mac.ts";
import { matchClient, matchMachine } from "./match.ts";
import { listen } from "./listen.ts";
import { readByRules, type Heard } from "./rules.ts";
import { isNamed } from "./shops.ts";
import { editDistance, plain } from "./vocabulary.ts";

export const MAX_TEXT = 2000;

/** Last form shown on screen, sent back by the interface while the caller is still talking. */
export interface Previous {
  clientId: string | null;
  machineId: string | null;
  symptom: string | null;
}

export interface CallOptions {
  /** The caller is still talking: rules only, no language model, and the form keeps steady. */
  live?: boolean;
  previous?: Previous;
  /** Rules drawn from human corrections. Only a severity counts here. */
  rules?: RegleLecon[];
}

// ---------- measured steps ----------

const round = (ms: number): number => Math.round(ms * 100) / 100;
const thousands = (n: number): string => n.toLocaleString("fr-FR");
const plural = (n: number, one: string, many = `${one}s`): string => `${thousands(n)} ${n > 1 ? many : one}`;

/** Runs one step of the answer and writes down what it really read and how long it took. */
function measured<T>(etapes: Etape[], source: string, run: () => T, tell: (result: T) => { detail: string; lignes?: number }): T {
  const start = performance.now();
  const result = run();
  const dureeMs = round(performance.now() - start);
  const { detail, lignes = null } = tell(result);
  etapes.push({ source, detail, lignes, dureeMs });
  return result;
}

let clientCount: number | null = null;
function countClients(): number {
  clientCount ??= (
    JSON.parse(readFileSync(join(process.cwd(), "lib", "data", "generated", "meta.json"), "utf8")) as { clients: number }
  ).clients;
  return clientCount;
}

// ---------- the contract ----------

/** A contract that ended because nobody signed again. Not one that the client cancelled, nor one that runs under another file. */
function endedContract(client: Client): ContratEchu | null {
  const contract = getContractOfClient(client.id);
  if (contract?.statut !== "échu non renouvelé" || !contract.fin) return null;
  if (client.memeSiret.some((id) => getClient(id)?.sousContrat)) return null;
  return { depuis: contract.fin, formule: contract.formule, prixAnnuelHt: contract.prixAnnuelHt };
}

// ---------- the form ----------

interface Reading {
  moteur: Moteur;
  moteurDetail?: MoteurDetail;
  text: string;
  heard: Heard;
}

/** Client, machine, severity and questions, from what was heard. Same code for every engine. */
export function buildAnswer(
  { moteur, moteurDetail, text, heard }: Reading,
  { live = false, previous, rules = [] }: CallOptions = {},
  etapes: Etape[] = [],
): AppelsResponse {
  const before = live ? previous : undefined;
  const questions: string[] = [];
  // While the caller talks, a question is shown only when it offers known answers: the rest may still be said.
  // Once the breakdown is said, what is missing is asked too: the person on the phone can still get the answer.
  const mayAsk = !live || heard.symptom !== null;
  const ask = (m: { question: string | null; isChoice: boolean } | null) => {
    if (m?.question && (m.isChoice || mayAsk)) questions.push(m.question);
  };

  // A cell on screen changes only when another client is clearly named. The sender gives an id:
  // it counts only if a word of that client's name is in the call, so an id alone reveals nothing.
  const onScreen = before?.clientId ? getClient(before.clientId) : null;
  const kept = onScreen && isNamed(onScreen, listen(text)) ? onScreen : null;

  const search: Etape[] = [];
  const match = measured(search, "Clients", () => matchClient(heard, text, live), (m) => ({
    detail: `${plural(m.near, "fiche proche", "fiches proches")} sur ${thousands(countClients())}`,
    lignes: countClients(),
  }));
  if (heard.names.length > 0 || match.near > 0) etapes.push(...search);
  const client: Client | null = match.found ?? kept;
  if (!client) ask(match);

  let machine: Machine | null = null;
  if (client) {
    const owner = client;
    const { id } = owner;
    const match = measured(etapes, "Machines", () => matchMachine(owner, heard.types, heard.brands, text), (m) => ({
      detail: `${plural(m.near, "machine possible", "machines possibles")} sur ${getMachinesOfClient(id).length} chez ce client`,
      lignes: getMachinesOfClient(id).length,
    }));
    const shown = before?.machineId ? getMachine(before.machineId) : null;
    // Two machines said: which one is a question, now and at the end of the call.
    const stillFits =
      shown?.clientId === id &&
      (heard.types.length === 0 || (heard.types.length === 1 && heard.types[0] === shown.type)) &&
      (heard.brands.length === 0 || heard.brands.includes(shown.marque ?? ""));
    machine = match.found ?? (stillFits ? shown : null);
    if (!machine) ask(match);
  } else if (heard.types.length === 0 && mayAsk) questions.push("Quelle machine est en panne ?");

  const symptom = steadySymptom(before?.symptom ?? null, heard.symptom, text);
  if (!symptom && !live) questions.push("Que fait la machine exactement ?");

  let visits = 0;
  if (machine) {
    const { id } = machine;
    visits = measured(etapes, "Visites", () => recentVisits(id, EXPORT_DAY), (n) => ({
      detail: `${plural(n, "visite")} en 12 mois sur cette machine`,
      lignes: getVisitsOfMachine(id).length,
    }));
  }
  const type = machine?.type ?? (heard.types.length === 1 ? heard.types[0] : null);
  const gravite = measured(
    etapes,
    "Gravité",
    () => {
      const underContract = client?.sousContrat ?? false;
      const proposed = proposeSeverity({ text, symptom, type, typesSaid: heard.types, visitsIn12Months: visits, underContract });
      return withHumanSeverity(proposed, { type, symptom }, rules);
    },
    (g) => ({ detail: `${g.niveau}, ${plural(g.raisons.length, "raison")}` }),
  );

  const contratEchu = client && endedContract(client);
  return {
    moteur,
    ...(moteurDetail && { moteurDetail }),
    enCours: live,
    transcription: text,
    fiche: {
      client: client && { id: client.id, nom: client.nom, ville: client.ville, sousContrat: client.sousContrat },
      machine: machine && { id: machine.id, type: machine.type, marque: machine.marque },
      symptome: symptom,
    },
    gravite,
    questionsAPoser: questions,
    ...(contratEchu && { contratEchu }),
    ...(heard.model && { refus: refusedInCall(heard.model, client, match.near) }),
    etapes,
  };
}

/** The symptom on screen stays while the caller still says it. It only grows: « ne fait plus », « ne fait plus de glace ». */
function steadySymptom(shown: string | null, now: string | null, text: string): string | null {
  // « glace », then « glaces »: the same words, heard again.
  if (shown && now && editDistance(norm(now), norm(shown)) <= 2) return shown;
  if (!shown || !plain(text).includes(` ${norm(shown)} `)) return now;
  return now && norm(now).startsWith(norm(shown)) ? now : shown;
}

// ---------- engines ----------

/** A finished call goes to a model first. While the caller talks: the rules only, in a few milliseconds. */
async function read(text: string, live: boolean, etapes: Etape[]): Promise<{ heard: Heard; reader: MoteurDetail; askedClaude: boolean }> {
  const models = { mac: readByMac, claude: readByClaude };
  const asked = live ? null : await askModels(text, models, "Fiche", etapes);
  if (asked?.answer) return { heard: asked.answer, reader: asked.reader, askedClaude: asked.askedClaude };
  const heard = measured(etapes, "Fiche", () => readByRules(text), () => ({ detail: "Règles, sans modèle" }));
  return { heard, reader: "regles", askedClaude: asked?.askedClaude ?? false };
}

async function answer(text: string, options: CallOptions, transcribedOnMac: boolean, etapes: Etape[]): Promise<AppelsResponse> {
  const { heard, reader, askedClaude } = await read(text, options.live ?? false, etapes);
  const moteur = await placeOf({ reader, askedClaude, transcribedOnMac });
  return buildAnswer({ moteur, moteurDetail: reader, text, heard }, options, etapes);
}

export async function answerText(input: string, options: CallOptions = {}): Promise<AppelsResponse> {
  const text = input.replace(/\s+/g, " ").trim();
  if (text.length > MAX_TEXT) throw new CallError("texte_trop_long");
  if (text === "" && !options.live) throw new CallError("texte_vide");
  return answer(text, options, false, []);
}

export async function answerAudio(audio: Uint8Array<ArrayBuffer>, options: CallOptions = {}): Promise<AppelsResponse> {
  if (audio.length === 0) throw new CallError("audio_illisible");
  const start = performance.now();
  const heard = await transcribeOnMac(audio).catch((error: unknown) => {
    // The first seconds of a call may be silent: the form stays as it is.
    if (options.live && error instanceof CallError && error.code === "voix_absente") return { text: "", seconds: 0 };
    throw error;
  });
  const etape: Etape = {
    source: "Transcription",
    detail: `${thousands(Math.round(heard.seconds))} s de voix, sur le Mac`,
    lignes: null,
    dureeMs: round(performance.now() - start),
  };
  return answer(heard.text, options, true, [etape]);
}
