// Asks the Mac for the past breakdowns closest in meaning (bge-m3 and ChromaDB, POST /cas-semblables).
import { askMac, isMacReachable } from "../call/mac.ts";
import { ASKED, type MacCase, type SimilarQuestion } from "./index.ts";

/** A proposal never waits longer than this for the Mac, health check included. */
export const BUDGET_MS = 1_000;
/**
 * The Mac does one thing at a time: during a transcription, this request waits its turn. A request that
 * is given up too early would make the shared client leave the Mac alone, for the calls too. So the
 * request keeps its own long limit, and only the waiting stops after `BUDGET_MS`.
 */
const REQUEST_TIMEOUT_MS = 8_000;
const MAX_SYMPTOM = 200;

async function ask(q: SimilarQuestion): Promise<MacCase[] | null> {
  if (!(await isMacReachable())) return null;
  const json = { symptome: q.symptom.slice(0, MAX_SYMPTOM), avant: q.before, type: q.type, marque: q.marque, limite: ASKED };
  const answer = await askMac("/cas-semblables", REQUEST_TIMEOUT_MS, { json });
  const cases = answer?.status === 200 ? answer.data.cas : null;
  if (!Array.isArray(cases)) return null;
  return cases.flatMap((c: { id?: unknown; distance?: unknown } | null) =>
    typeof c?.id === "string" && typeof c.distance === "number" && Number.isFinite(c.distance)
      ? [{ id: c.id, distance: c.distance }]
      : [],
  );
}

/** Null when the Mac is off, busy or late. */
export async function askSimilar(q: SimilarQuestion): Promise<MacCase[] | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>((done) => {
    timer = setTimeout(() => done(null), BUDGET_MS);
  });
  try {
    return await Promise.race([ask(q), late]);
  } finally {
    clearTimeout(timer);
  }
}
