// Spoken durations to minutes: « une heure dix », « 1h10 », « trois quarts d'heure », « vingt minutes ».
// A dictation that gives two different durations gives none: Prome never picks one.
import { norm } from "../../data/index.ts";

const UNITS: Record<string, number> = {
  zero: 0, un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10,
  onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, vingt: 20, trente: 30, quarante: 40,
  cinquante: 50, soixante: 60,
}; // prettier-ignore

const HOUR = new Set(["heure", "heures", "h"]);
const MINUTE = new Set(["minute", "minutes", "min", "mn", "mns"]);

/** Reads a number at `i`: digits, or words (« vingt et un », « soixante dix », « quatre vingt »). */
function readNumber(tokens: string[], i: number): { value: number; next: number } | null {
  if (/^\d+$/.test(tokens[i] ?? "")) return { value: Number(tokens[i]), next: i + 1 };
  let value = 0;
  let j = i;
  for (; j < tokens.length; j++) {
    const t = tokens[j];
    if (t === "quatre" && /^vingts?$/.test(tokens[j + 1] ?? "")) {
      value += 80;
      j++;
    } else if (Object.hasOwn(UNITS, t)) value += UNITS[t];
    else if (t === "et" && j > i && Object.hasOwn(UNITS, tokens[j + 1] ?? "")) continue;
    else break;
  }
  return j > i ? { value, next: j } : null;
}

/** Every distinct duration said in the text, in minutes. */
export function durationsSaid(text: string): number[] {
  const spoken = ` ${norm(text)} `
    .replace(/(\d+) ?h(?![a-z]) ?(\d+)?/g, " $1 heure $2 ")
    .replace(/(?:trois quarts|3 quarts) d heure/g, " 45 minutes ")
    .replace(/un quart d heure/g, " 15 minutes ")
    .replace(/demie? heure/g, " 30 minutes ");
  const tokens = spoken.split(" ").filter(Boolean);
  const found = new Set<number>();
  for (let i = 0; i < tokens.length; i++) {
    const n = readNumber(tokens, i);
    if (!n) continue;
    const unit = tokens[n.next];
    if (MINUTE.has(unit)) found.add(n.value);
    else if (HOUR.has(unit)) {
      let minutes = n.value * 60;
      let at = n.next + 1;
      const after = tokens[at] === "et" ? tokens[at + 1] : tokens[at];
      if (after === "demi" || after === "demie") minutes += 30;
      else if (after === "quart") minutes += 15;
      else {
        if (tokens[at] === "et") at++;
        const rest = readNumber(tokens, at);
        // « une heure dix », « deux heures trente », « une heure 10 minutes ».
        if (rest && !HOUR.has(tokens[rest.next] ?? "") && rest.value < 60) minutes += rest.value;
      }
      found.add(minutes);
    } else continue;
    i = n.next - 1;
  }
  return [...found].filter((m) => m >= 1 && m <= 600);
}

/** The duration, or `null` when none or several were said. */
export function durationSaid(text: string): number | null {
  const all = durationsSaid(text);
  return all.length === 1 ? all[0] : null;
}

export function sayDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, "0")}`;
}
