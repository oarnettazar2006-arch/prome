// Limits at the door of the routes that use a model: how often, and how much.
import { hasStagePass, withCaller } from "../caller.ts";
import { CallError } from "./errors.ts";

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;
const MAX_VISITORS = 5_000;

/**
 * Per address and per minute. A whole room shares one address on the Wi-Fi of a school: ten people who call at the
 * same time send about 200 requests a minute. What these limits stop is a script. The Mac has its own short line
 * (mac/app.py), and the paid model its own limits below.
 */
export const PER_MINUTE = { requests: 600, finished: 100 };
/** Answers of the paid model for one address. One costs half a cent: half of the daily budget of `claude.ts` at most. */
const PAID = { perMinute: 30, perDay: 200 };

type Counters = Map<string, { since: number; count: number }>;
/** Money is counted apart: a crowd at the door never erases what an address has already spent. */
const atTheDoor: Counters = new Map();
const paid: Counters = new Map();

/** Counts one request of this kind for this address. Kept in memory: enough for one day of demo. */
function isUnder(seen: Counters, request: Request, kind: string, most: number, windowMs: number, now = Date.now()): boolean {
  const from = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const address = `${kind} ${from}`;
  const visitor = seen.get(address);
  if (visitor && now - visitor.since < windowMs) return ++visitor.count <= most;
  // A map keeps its order: an address that starts again goes last, and the first one is the oldest.
  seen.delete(address);
  if (seen.size >= MAX_VISITORS) seen.delete(seen.keys().next().value as string);
  seen.set(address, { since: now, count: 1 });
  return true;
}

export function limitRate(request: Request, kind: string, perMinute: number, now = Date.now()): void {
  if (!hasStagePass(request) && !isUnder(atTheDoor, request, kind, perMinute, MINUTE_MS, now))
    throw new CallError("trop_de_demandes");
}

/** Runs the work of one request, knowing who asks: the Mac works for the stage first, the paid model is counted. */
export function forCaller<T>(request: Request, work: () => T): T {
  const onStage = hasStagePass(request);
  const mayPay = () =>
    onStage ||
    (isUnder(paid, request, "minute", PAID.perMinute, MINUTE_MS) && isUnder(paid, request, "day", PAID.perDay, DAY_MS));
  return withCaller({ onStage, mayPay }, work);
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
