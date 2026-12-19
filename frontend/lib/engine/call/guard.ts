// Limits at the door of POST /api/appels: how often, and how much.
import { CallError } from "./errors.ts";

const WINDOW_MS = 60_000;
const MAX_VISITORS = 5_000;

const seen = new Map<string, { since: number; count: number }>();

/** Counts the requests of one kind and one address over a minute. Kept in memory: enough for one day of demo. */
export function limitRate(request: Request, kind: string, perMinute: number, now = Date.now()): void {
  const from = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const address = `${kind} ${from}`;
  if (seen.size > MAX_VISITORS) seen.clear();
  const visitor = seen.get(address);
  if (!visitor || now - visitor.since >= WINDOW_MS) {
    seen.set(address, { since: now, count: 1 });
    return;
  }
  visitor.count++;
  if (visitor.count > perMinute) throw new CallError("trop_de_demandes");
}

/** Reads a body and stops at the limit, whatever the Content-Length header says. */
export async function readBody(request: Request, limit: number, tooLong: "texte_trop_long" | "audio_trop_long") {
  if (Number(request.headers.get("content-length") ?? 0) > limit) throw new CallError(tooLong);
  if (!request.body) throw new CallError("requete_invalide");
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = request.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      await reader.cancel();
      throw new CallError(tooLong);
    }
    chunks.push(value);
  }
  const body = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    body.set(chunk, at);
    at += chunk.length;
  }
  return body;
}
