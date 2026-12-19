import { CallError, errorResponse } from "@/lib/engine/call/errors";
import { limitRate, readBody } from "@/lib/engine/call/guard";
import { answerAudio, answerText } from "@/lib/engine/call/index";

export const maxDuration = 60;

const CALLS_PER_MINUTE = 20;
const MAX_AUDIO_BYTES = 4 * 1024 * 1024;
/** The envelope of a multipart body around the file. */
const ENVELOPE_BYTES = 8 * 1024;
const MAX_JSON_BYTES = 16 * 1024;

/** One call: an audio recording (field `audio`) or `{ "texte": "..." }`. Contract: docs/API.md. */
export async function POST(request: Request) {
  try {
    limitRate(request, CALLS_PER_MINUTE);
    const type = request.headers.get("content-type") ?? "";
    if (type.startsWith("multipart/form-data")) return Response.json(await answerAudio(await readAudio(request, type)));
    if (type.startsWith("application/json")) return Response.json(await answerText(await readText(request)));
    throw new CallError("requete_invalide");
  } catch (error) {
    return errorResponse(error);
  }
}

async function readAudio(request: Request, type: string): Promise<Uint8Array<ArrayBuffer>> {
  const body = await readBody(request, MAX_AUDIO_BYTES + ENVELOPE_BYTES, "audio_trop_long");
  const form = await new Response(body, { headers: { "content-type": type } }).formData().catch(() => null);
  const file = form?.get("audio");
  if (!(file instanceof File)) throw new CallError("requete_invalide");
  if (file.size > MAX_AUDIO_BYTES) throw new CallError("audio_trop_long");
  return new Uint8Array(await file.arrayBuffer());
}

async function readText(request: Request): Promise<string> {
  const body = await readBody(request, MAX_JSON_BYTES, "texte_trop_long");
  try {
    const data: unknown = JSON.parse(new TextDecoder().decode(body));
    if (data && typeof data === "object" && "texte" in data && typeof data.texte === "string") return data.texte;
  } catch {
    // Not JSON: same answer as a missing field.
  }
  throw new CallError("requete_invalide");
}
