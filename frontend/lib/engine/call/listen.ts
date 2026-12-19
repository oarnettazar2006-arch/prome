// The words of a call, one by one, with their place in the text. Also how close two spoken words are.
import { norm } from "../../data/index.ts";

export interface Token {
  /** Lower case, no accent: "quartier", "6e", "co". */
  word: string;
  /** Place in the original text. */
  at: number;
  end: number;
  /** A punctuation mark separates this word from the one before. */
  stop: boolean;
  /** Written with a capital letter. */
  capital: boolean;
}

/** No French word of a name or a town is longer. A longer one is noise, and costly to compare. */
const MAX_LETTERS = 25;

/** « et compagnie », « and Co », « éco »: how a transcription writes « & Co ». */
const AND_CO = new Set(["co", "compagnie", "company", "cie", "ko", "caux", "cau", "eco", "echo"]);
const ORDINALS =
  "premier deuxieme troisieme quatrieme cinquieme sixieme septieme huitieme neuvieme dixieme onzieme douzieme treizieme quatorzieme quinzieme seizieme"
    .split(" ");

/** One written form for words that are said the same way: "sixième" and "6ème", "St" and "Saint". */
export function usual(word: string): string {
  if (AND_CO.has(word)) return "co";
  if (word === "st") return "saint";
  if (word === "ste") return "sainte";
  const rank = ORDINALS.indexOf(word);
  if (rank !== -1) return rank === 0 ? "1er" : `${rank + 1}e`;
  if (word === "vingtieme") return "20e";
  const digits = /^(\d{1,2})(?:e|eme|ieme|er)$/.exec(word);
  return digits ? (digits[1] === "1" ? "1er" : `${digits[1]}e`) : word;
}

export function listen(text: string): Token[] {
  const tokens: Token[] = [];
  let end = 0;
  for (const m of text.matchAll(/[\p{L}\p{N}]+/gu)) {
    const raw = m[0];
    const at = m.index;
    const stop = /[.,;:!?\n()[\]{}<>"=]/.test(text.slice(end, at));
    const last = tokens[tokens.length - 1];
    end = at + raw.length;
    const word = raw.length > MAX_LETTERS ? "" : usual(norm(raw.replace(/œ/gi, "oe")).replaceAll(" ", ""));
    // « dix-septième » is one number.
    if (!stop && last?.word === "dix" && ["7e", "8e", "9e"].includes(word)) {
      last.word = `1${word}`;
      last.end = end;
      continue;
    }
    tokens.push({ word, at, end, stop, capital: /^\p{Lu}/u.test(raw) });
  }
  return tokens;
}

// ---------- closeness of two words ----------

export function editDistance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++)
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

/** Same sound, different spelling on the phone: Polaris and Polarys, Cartier and Quartier. */
export function sound(word: string): string {
  return word
    .replace(/ph/g, "f")
    .replace(/c(?=[ei])/g, "s")
    .replace(/qu|ck|k/g, "c")
    .replace(/z/g, "s")
    .replace(/y/g, "i")
    .replace(/eau|au/g, "o")
    .replace(/[eh]/g, "")
    .replace(/(.)\1+/g, "$1")
    .replace(/[stdx]$/, "");
}

/**
 * How far a word that was said is from a known one. 0: the same word, or the same sound.
 * 1 or 2: that many wrong letters, in a long word. `null`: another word.
 * Short words are never guessed: « Pino » is not « Nino ».
 */
export function distance(said: string, known: string): 0 | 1 | 2 | null {
  if (said === known || `${said}s` === known || said === `${known}s`) return 0;
  const shortest = Math.min(said.length, known.length);
  if (shortest < 5 || Math.abs(said.length - known.length) > 2) return null;
  if (shortest >= 6 && sound(said) === sound(known)) return 0;
  const wrong = editDistance(said, known);
  if (wrong === 1) return 1;
  return wrong === 2 && shortest >= 7 ? 2 : null;
}
