// Who reads a text, in order: the model of the Mac, then Claude when the Mac does not answer, then plain rules.
// One order for a call and for a dictated report, and one light that tells the truth about it.
import type { Etape, MoteurDetail, MoteurResponse } from "../api/types.ts";
import { healthAge, macState, placeOf } from "./call/mac.ts";
import { isClaudeReady } from "./claude.ts";

/** Reads a text with one model. `null`: no answer, the next reader takes over. */
type Ask<T> = (text: string) => Promise<T | null>;

export interface Read<T> {
  /** `null`: no model answered, the caller uses its rules. */
  answer: T | null;
  reader: MoteurDetail;
}

/** Asks the models in order, and writes down the one that answered, with the time it really took. */
export async function askModels<T>(text: string, ask: { mac: Ask<T>; claude: Ask<T> }, source: string, etapes: Etape[]): Promise<Read<T>> {
  const models = [
    { reader: "modele_local", detail: "Modèle local sur le Mac", when: "ready", read: ask.mac },
    // Claude replaces a Mac that does not answer. A busy Mac is still there: then the rules answer.
    { reader: "claude", detail: "Claude, en ligne", when: "away", read: ask.claude },
  ] as const;
  for (const { reader, detail, when, read } of models) {
    // Asked before each one: the Mac may stop in the middle.
    if ((await macState()) !== when) continue;
    const start = performance.now();
    const answer = await read(text);
    if (answer === null) continue;
    etapes.push({ source, detail, lignes: null, dureeMs: Math.round((performance.now() - start) * 100) / 100 });
    return { answer, reader };
  }
  return { answer: null, reader: "regles" };
}

/** Who would read a finished call right now, in the same order. */
export async function engineNow(): Promise<MoteurResponse> {
  const state = await macState();
  const moteurDetail: MoteurDetail =
    state === "ready" ? "modele_local" : state === "away" && isClaudeReady() ? "claude" : "regles";
  return {
    moteur: await placeOf(moteurDetail),
    moteurDetail,
    macJoignable: state !== "away",
    macOccupe: state === "busy",
    verifieIlYaMs: healthAge(),
  };
}
