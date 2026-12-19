// Reads a dictated report with the local model on the Mac (mac/report.py), then checks every answer
// against the words of the dictation. The model only chooses among what the dictation says.
import { norm } from "../../data/index.ts";
import { askMac } from "../call/mac.ts";
import { editDistance } from "../call/vocabulary.ts";
import { resultsSupported, type Resultat } from "./rules.ts";

const REPORT_TIMEOUT_MS = 8_000;
export const RESULTS = new Set<string>(["resolu", "piece_a_commander", "non_resolu", "devis_a_faire"]);

export interface ModelReport {
  resultat: Resultat | null;
  cause: string | null;
  texte: string | null;
}

const string = (v: unknown): string | null => (typeof v === "string" && v.trim() !== "" ? v.trim().slice(0, 400) : null);

/** The share of the words of `words` that were really said (give or take a letter for the long ones). */
export function shareSaid(words: string, text: string): number {
  const said = norm(text).split(" ");
  const asked = norm(words)
    .split(" ")
    .filter((w) => w.length > 2 || /\d/.test(w));
  if (asked.length === 0) return 0;
  const heard = asked.filter((w) => said.some((s) => s === w || (w.length >= 5 && editDistance(w, s) <= 1)));
  return heard.length / asked.length;
}

/** Words the sentences of a report may add: they come from the fixed phrases of `writeText`. */
const FIXED = new Set(
  "panne reglee piece changee commander non a revoir devis faire cause duree sur place reference confirmer resultat precise cite pieces changees".split(" "),
);

/** Asks the Mac. `null`: it is gone or busy, and the caller uses the rules. */
export async function readByMac(text: string): Promise<ModelReport | null> {
  const answer = await askMac("/compte-rendu", REPORT_TIMEOUT_MS, { json: { texte: text } });
  return answer?.status === 200 ? checkReport(text, answer.data) : null;
}

/** Nothing the model writes gets through unless the dictation says it too. */
export function checkReport(text: string, raw: Record<string, unknown>): ModelReport {
  const resultat = typeof raw.resultat === "string" && RESULTS.has(raw.resultat) ? (raw.resultat as Resultat) : null;
  const cause = string(raw.cause);
  const texte = string(raw.texte);
  return {
    // A result is kept when the dictation has words that point to it.
    resultat: resultat && resultsSupported(text).includes(resultat) ? resultat : null,
    cause: cause && shareSaid(cause, text) >= 0.8 && deniesNothingNew(cause, text) ? cause : null,
    // A sentence is kept when each of its words was said, or belongs to the fixed phrases.
    texte: texte && sentenceIsFaithful(texte, text) && deniesNothingNew(texte, text) ? texte : null,
  };
}

const DENIALS = new Set("pas non ni jamais sans aucun aucune rien".split(" "));

/** « Pompe pas changée », when the technician said « pompe changée »: one short word, and the report says the opposite. */
function deniesNothingNew(written: string, text: string): boolean {
  const said = ` ${norm(text)} `;
  const words = norm(written).split(" ");
  // The same denial of the same word must have been said.
  return words.every((w, i) => !DENIALS.has(w) || said.includes(` ${[w, ...words.slice(i + 1, i + 2)].join(" ")} `));
}

function sentenceIsFaithful(sentence: string, text: string): boolean {
  const said = norm(text).split(" ");
  const words = norm(sentence).split(" ").filter(Boolean);
  if (words.length === 0 || words.length > 60) return false;
  const strange = words.filter((w) => !FIXED.has(w) && !said.some((s) => s === w || (w.length >= 5 && editDistance(w, s) <= 1)));
  // « Panne réglée » is a fixed phrase. A new number, name or part is not.
  return strange.filter((w) => w.length > 3 || /\d/.test(w)).length === 0;
}
