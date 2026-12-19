import { CallError, errorResponse } from "@/lib/engine/call/errors";
import { limitRate, readBody } from "@/lib/engine/call/guard";
import { answerAudio, answerText, type Previous } from "@/lib/engine/call/index";
import { checkLessons } from "@/lib/engine/learning/correction";
import { allow } from "@/lib/harness/policy";

export const maxDuration = 60;

/** Every request, whatever it says. */
const REQUESTS_PER_MINUTE = 80;
/** Finished calls only: they use the language model. A call in progress sends a request every 3 to 4 seconds. */
const CALLS_PER_MINUTE = 20;
const MAX_AUDIO_BYTES = 4 * 1024 * 1024;
/** The envelope of a multipart body around the file, with the form shown on screen. */
const ENVELOPE_BYTES = 16 * 1024;
const MAX_JSON_BYTES = 16 * 1024;

/** One call: an audio recording (field `audio`) or `{ "texte": "..." }`. Contract: docs/API.md. */
export async function POST(request: Request) {
  allow("remplir_fiche");
  try {
    limitRate(request, "all", REQUESTS_PER_MINUTE);
    const type = request.headers.get("content-type") ?? "";
    const isAudio = type.startsWith("multipart/form-data");
    if (!isAudio && !type.startsWith("application/json")) throw new CallError("requete_invalide");
    const { content, live, shown, lessons } = isAudio ? await readAudio(request, type) : await readText(request);
    if (!live) limitRate(request, "call", CALLS_PER_MINUTE);
    const options = { live, previous: readPrevious(shown), rules: readRules(lessons) };
    return Response.json(
      typeof content === "string" ? await answerText(content, options) : await answerAudio(content, options),
    );
  } catch (error) {
    return errorResponse(error);
  }
}

interface Input {
  content: string | Uint8Array<ArrayBuffer>;
  live: boolean;
  shown: unknown;
  lessons: unknown;
}

async function readAudio(request: Request, type: string): Promise<Input> {
  const body = await readBody(request, MAX_AUDIO_BYTES + ENVELOPE_BYTES, "audio_trop_long");
  const form = await new Response(body, { headers: { "content-type": type } }).formData().catch(() => null);
  const file = form?.get("audio");
  if (!(file instanceof File)) throw new CallError("requete_invalide");
  if (file.size > MAX_AUDIO_BYTES) throw new CallError("audio_trop_long");
  const shown = form?.get("fiche");
  const lessons = form?.get("lecons");
  return {
    content: new Uint8Array(await file.arrayBuffer()),
    live: form?.get("enCours") === "true",
    shown: typeof shown === "string" ? parse(shown) : undefined,
    lessons: typeof lessons === "string" ? parse(lessons) : undefined,
  };
}

async function readText(request: Request): Promise<Input> {
  const data = parse(new TextDecoder().decode(await readBody(request, MAX_JSON_BYTES, "texte_trop_long")));
  if (!isRecord(data) || typeof data.texte !== "string") throw new CallError("requete_invalide");
  return { content: data.texte, live: data.enCours === true, shown: data.fiche, lessons: data.lecons };
}

/** Rules drawn from corrections. Their words, type and level are checked: no free text goes further. */
function readRules(lessons: unknown) {
  try {
    return checkLessons(lessons);
  } catch {
    throw new CallError("requete_invalide");
  }
}

function parse(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

/** Keeps the two ids and the words of the form shown on screen. Names and places are read again from our files. */
function readPrevious(shown: unknown): Previous | undefined {
  if (!isRecord(shown)) return undefined;
  const id = (value: unknown) => (isRecord(value) && typeof value.id === "string" ? value.id : null);
  return {
    clientId: id(shown.client),
    machineId: id(shown.machine),
    symptom: typeof shown.symptome === "string" ? shown.symptome.slice(0, 120) : null,
  };
}
