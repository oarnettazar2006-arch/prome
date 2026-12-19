// The decisions of the voice client, without browser nor React: tested in client.test.mjs.
import type { MoteurResponse } from "../api/types.ts";

// ---------- limits ----------

/** Rhythm of the requests while the person talks. One at a time. */
export const LIVE_EVERY_MS = 3_000;
/** The longest call, whoever listens. */
export const MAX_VOICE_S = 120;
/** What the Mac accepts from a visitor, until `/api/moteur` says more (`voixMaxS`). */
export const PUBLIC_VOICE_S = 45;
/** Listening stops this long before the limit: the last sound still has to fit. */
export const VOICE_MARGIN_S = 2;
/** The server refuses more than 4 MB. */
export const MAX_AUDIO_BYTES = 3.9 * 1024 * 1024;
export const MAX_TEXT = 2_000;
/** Below this, the sound that nobody transcribed holds no word worth a warning. */
export const SILENT_GAP_MS = 1_000;
/** Sound the Mac could not read is sent again at this rhythm, in case the Mac comes back during the call. */
export const RETRY_LOST_MS = 6_000;
/** What we know about the Mac is trusted this long when the person picks up. */
export const ENGINE_MEMORY_MS = 30_000;
/** Younger than this, the Mac is not asked again. The server keeps its own answer as long. */
export const ENGINE_FRESH_MS = 5_000;

// ---------- faults ----------

/** Faults found in the browser. Those of the server keep their own code and sentence (docs/API.md). */
const SENTENCES = {
  micro_refuse: "Le micro est bloqué. Il faut l'autoriser dans le navigateur, ou écrire le texte.",
  micro_absent: "Aucun micro trouvé. Il reste la saisie du texte.",
  navigateur_sans_ecoute: "Le Mac ne répond pas, et ce navigateur ne sait pas écouter seul. Il reste la saisie du texte.",
  ecoute_impossible: "La reconnaissance vocale du navigateur ne répond pas. Il reste la saisie du texte.",
  voix_absente: "Aucune voix entendue. Parler plus près du micro, ou écrire le texte.",
  texte_vide: "Aucun mot à envoyer.",
  mac_perdu: "Le Mac s'est arrêté avant d'avoir lu la voix. En recommençant, le navigateur écoutera.",
  reseau: "Pas de connexion. Réessayer dans un instant.",
  delai: "La réponse tarde trop. Réessayer.",
  erreur_interne: "La demande n'a pas pu être traitée. Réessayer.",
} as const;

export type LocalCode = keyof typeof SENTENCES;

export class Fault extends Error {
  readonly code: string;
  /** The page to open instead, when the server gives one (`/api/dossiers` without the Mac). */
  readonly lien: string | null;

  constructor(code: LocalCode | (string & {}), message?: string, lien: string | null = null) {
    super(message ?? SENTENCES[code as LocalCode] ?? SENTENCES.erreur_interne);
    this.code = code;
    this.lien = lien;
  }
}

/** Why listening stopped by itself, ready to display. */
export const limitSentence = (seconds: number): string =>
  `L'écoute s'est arrêtée seule : la limite est de ${seconds % 60 === 0 ? `${seconds / 60} minutes` : `${seconds} secondes`}. Tout ce qui a été dit est envoyé.`;
export const TOO_HEAVY = "L'écoute s'est arrêtée seule : l'enregistrement devenait trop lourd. Tout ce qui a été dit est envoyé.";
export const UNPLUGGED = "Le micro s'est coupé. Tout ce qui a été dit est envoyé.";

export const toFault = (error: unknown): Fault => (error instanceof Fault ? error : new Fault("erreur_interne"));

/** Name of the refusal of `getUserMedia`. */
export const microphoneFault = (name: string): LocalCode =>
  name === "NotAllowedError" || name === "SecurityError" ? "micro_refuse" : "micro_absent";

/** Error of the browser's speech recognition. `null`: a silence or a restart, listening goes on. */
export function recognitionFault(error: string): LocalCode | null {
  if (error === "no-speech" || error === "aborted") return null;
  if (error === "not-allowed") return "micro_refuse";
  if (error === "audio-capture") return "micro_absent";
  return "ecoute_impossible";
}

// ---------- who listens ----------

/** The Mac would read a voice sent now. Busy with the stage or another call, it would refuse it. */
export const macListens = (r: MoteurResponse): boolean => r.macJoignable && r.macOccupe !== true;

/** The Mac said itself that it cannot read this voice. */
export const macGone = (code: string): boolean => code === "mac_injoignable" || code === "mac_occupe";

/** One failed request during the call: does the browser take over? `misses` counts the failures in a row, this one included. */
export const browserTakesOver = (code: string, misses: number): boolean =>
  macGone(code) || (code !== "trop_de_demandes" && misses >= 2);

// ---------- words ----------

export const joinWords = (...parts: string[]): string =>
  parts
    .map((p) => p.trim())
    .filter(Boolean)
    .join(" ");

/** The first `max` characters, without cutting a word. A call says who and what at the beginning. */
export function cutText(text: string, max = MAX_TEXT): string {
  const clean = text.trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max + 1);
  const space = cut.lastIndexOf(" ");
  return cut.slice(0, space > 0 ? space : max).trim();
}

/**
 * The text of one session of the browser's recognition. Chrome on Android repeats the beginning in each result
 * (« bonjour », « bonjour c'est », « bonjour c'est moi »): a result that starts with the one before replaces it.
 */
export function textOfResults(transcripts: string[]): string {
  const kept: string[] = [];
  for (const transcript of transcripts) {
    const words = transcript.trim();
    const last = kept.at(-1);
    if (last !== undefined && `${words} `.toLowerCase().startsWith(`${last} `.toLowerCase())) kept.pop();
    if (words) kept.push(words);
  }
  return joinWords(...kept);
}
