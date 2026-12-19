import { CallError, errorResponse } from "@/lib/engine/call/errors";
import { PER_MINUTE, forCaller, limitRate, readBody } from "@/lib/engine/call/guard";
import { ReportError, reportError } from "@/lib/engine/report/errors";
import { reportFromAudio, reportFromText } from "@/lib/engine/report/index";
import { allow } from "@/lib/harness/policy";

export const maxDuration = 60;

const MAX_AUDIO_BYTES = 4 * 1024 * 1024;
const ENVELOPE_BYTES = 16 * 1024;
const MAX_JSON_BYTES = 16 * 1024;

/** One dictated report: an audio recording (field `audio`) or `{ "texte": "..." }`, with `machineId`. Contract: docs/API.md. */
export async function POST(request: Request) {
  allow("rediger_brouillon");
  try {
    limitRate(request, "all", PER_MINUTE.requests);
    // Every report uses a model.
    limitRate(request, "report", PER_MINUTE.finished);
    const type = request.headers.get("content-type") ?? "";
    if (type.startsWith("multipart/form-data")) {
      const body = await readBody(request, MAX_AUDIO_BYTES + ENVELOPE_BYTES, "audio_trop_long");
      const form = await new Response(body, { headers: { "content-type": type } }).formData().catch(() => null);
      const file = form?.get("audio");
      if (!(file instanceof File)) throw new CallError("requete_invalide");
      if (file.size > MAX_AUDIO_BYTES) throw new CallError("audio_trop_long");
      const audio = new Uint8Array(await file.arrayBuffer());
      return Response.json(await forCaller(request, () => reportFromAudio(audio, form?.get("machineId"))));
    }
    if (!type.startsWith("application/json")) throw new CallError("requete_invalide");
    const data = parse(new TextDecoder().decode(await readBody(request, MAX_JSON_BYTES, "texte_trop_long")));
    if (typeof data !== "object" || data === null || typeof (data as { texte?: unknown }).texte !== "string")
      throw new CallError("requete_invalide");
    const { texte, machineId } = data as { texte: string; machineId?: unknown };
    return Response.json(await forCaller(request, () => reportFromText(texte, machineId)));
  } catch (error) {
    if (error instanceof ReportError) return reportError(error);
    if (!(error instanceof CallError)) console.error("POST /api/comptes-rendus:", error instanceof Error ? error.name : "unknown");
    return errorResponse(error instanceof CallError ? error : new CallError("erreur_interne"));
  }
}

function parse(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
}
