// Who reads a text, in order: the model of the Mac, then Claude when the Mac does not answer, then plain rules.
// One order for a call and for a dictated report, and one light that tells the truth about it.
import type { Etape, MoteurDetail, MoteurResponse } from "../api/types.ts";
import { healthAge, macState, placeOf } from "./call/mac.ts";
import { isOnStage } from "./caller.ts";
import { isClaudeReady, type Tried } from "./claude.ts";

/** What the Mac accepts: `VOICE` in mac/app.py. A test compares the two. */
export const VOICE_SECONDS = { stage: 120, public: 45 };

export interface Read<T> {
  /** `null`: no model answered, the caller uses its rules. */
  answer: T | null;
  reader: MoteurDetail;
  /** The words were sent to Claude, whatever it answered. */
  askedClaude: boolean;
}

/** The two models, each reading a text its own way. */
export interface Models<T> {
  mac: (text: string) => Promise<T | null>;
  claude: (text: string) => Promise<Tried<T>>;
}

/** Asks the models in order, and writes down what really happened, with the time it took. */
export async function askModels<T>(text: string, ask: Models<T>, source: string, etapes: Etape[]): Promise<Read<T>> {
  const start = performance.now();
  const step = (detail: string, since: number) =>
    etapes.push({ source, detail, lignes: null, dureeMs: Math.round((performance.now() - since) * 100) / 100 });

  if ((await macState()) === "ready") {
    const answer = await ask.mac(text);
    if (answer !== null) {
      step("Modèle local sur le Mac", start);
      return { answer, reader: "modele_local", askedClaude: false };
    }
  }
  // Asked again: the Mac may have stopped in the middle. Claude replaces a Mac that does not answer.
  // A busy Mac is still there: then the rules answer.
  if ((await macState()) !== "away") return { answer: null, reader: "regles", askedClaude: false };
  const sentAt = performance.now();
  const { sent, answer } = await ask.claude(text);
  if (sent) step(answer === null ? "Claude, en ligne : pas de réponse" : "Claude, en ligne", sentAt);
  return { answer, reader: answer === null ? "regles" : "claude", askedClaude: sent };
}

/** Who would read a finished call right now, in the same order. */
export async function engineNow(): Promise<MoteurResponse> {
  const state = await macState();
  const moteurDetail: MoteurDetail =
    state === "ready" ? "modele_local" : state === "away" && isClaudeReady() ? "claude" : "regles";
  return {
    moteur: await placeOf({ reader: moteurDetail }),
    moteurDetail,
    macJoignable: state !== "away",
    macOccupe: state === "busy",
    voixMaxS: isOnStage() ? VOICE_SECONDS.stage : VOICE_SECONDS.public,
    verifieIlYaMs: healthAge(),
  };
}
