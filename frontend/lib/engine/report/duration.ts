// Spoken durations to minutes: « une heure dix », « 1h10 », « deux heures moins le quart », « vingt minutes ».
// A dictation that gives two different durations gives none: Prome never picks one.
import { norm } from "../../data/index.ts";

const UNITS: Record<string, number> = {
  zero: 0, un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10,
  onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, vingt: 20, trente: 30, quarante: 40,
  cinquante: 50, soixante: 60,
}; // prettier-ignore

const HOUR = new Set(["heure", "heures", "h"]);
const MINUTE = new Set(["minute", "minutes", "min", "mn", "mns"]);

/** Can `next` follow `last` inside one number? « vingt cinq », « soixante dix », « dix sept »: yes. « deux vingt », « un deux »: no, they are two numbers. */
function continues(last: number, next: number): boolean {
  if (last >= 20) return last % 10 === 0 && (next < 10 || (next >= 10 && next <= 16 && (last === 60 || last === 80)));
  return last === 10 && next >= 7 && next <= 9;
}

/** Reads a number at `i`: digits, or words (« vingt et un », « soixante dix », « quatre vingt »). */
function readNumber(tokens: string[], i: number): { value: number; next: number } | null {
  if (/^\d+$/.test(tokens[i] ?? "")) return { value: Number(tokens[i]), next: i + 1 };
  let value = 0;
  let last = -1;
  let j = i;
  for (; j < tokens.length; j++) {
    const t = tokens[j];
    let part: number | null = null;
    let width = 1;
    if (t === "quatre" && /^vingts?$/.test(tokens[j + 1] ?? "")) {
      part = 80;
      width = 2;
    } else if (Object.hasOwn(UNITS, t)) part = UNITS[t];
    else if (t === "et" && j > i && last >= 20 && Object.hasOwn(UNITS, tokens[j + 1] ?? "") && UNITS[tokens[j + 1]] <= 11) {
      continue;
    } else break;
    if (last !== -1 && !continues(last, part)) break;
    value += part;
    last = part;
    j += width - 1;
  }
  return j > i ? { value, next: j } : null;
}

/**
 * What is taken off the hours, at `i`: « moins le quart », « moins dix ». `null`: nothing is.
 * « moins la pause » takes something off that has no number: `minutes` is then `null`, and the duration is unknown.
 */
function takenOff(tokens: string[], i: number): { minutes: number | null; next: number } | null {
  if (tokens[i] !== "moins") return null;
  const at = ["le", "un"].includes(tokens[i + 1] ?? "") && tokens[i + 2] === "quart" ? i + 2 : i + 1;
  if (tokens[at] === "quart") return { minutes: 15, next: at + 1 };
  const n = readNumber(tokens, i + 1);
  if (n && n.value < 60 && MINUTE.has(tokens[n.next] ?? "")) return { minutes: n.value, next: n.next + 1 };
  // Without « minutes », people say five, ten, twenty. « moins deux pauses » is something else.
  if (n && n.value < 60 && n.value % 5 === 0 && !HOUR.has(tokens[n.next] ?? "")) return { minutes: n.value, next: n.next };
  // « deux heures, moins longtemps que prévu »: another sentence starts here.
  return n || ["le", "la", "l", "les", "mon", "ma", "mes"].includes(tokens[i + 1] ?? "") ? { minutes: null, next: i + 1 } : null;
}

/** « à », kept apart from « il a » when the accents are removed. */
const AT = "atsign";

/** « à neuf heures », « vers dix heures », « de neuf heures à onze heures »: times of the day, not a duration. */
function isTimeOfDay(tokens: string[], number: number, afterHours: number): boolean {
  if ([AT, "vers"].includes(tokens[number - 1] ?? "")) return true;
  const end = tokens[afterHours] === AT ? readNumber(tokens, afterHours + 1) : null;
  return end !== null && HOUR.has(tokens[end.next] ?? "");
}

/** « moins d'une heure », « moins de vingt minutes »: how long exactly is not said. */
const isLessThan = (tokens: string[], number: number): boolean =>
  ["de", "d"].includes(tokens[number - 1] ?? "") && tokens[number - 2] === "moins";

interface Piece {
  found: number[];
  /** Hours said with nothing after them in this piece: « … une heure. » The next piece may finish the duration. */
  trailing: number | null;
}

function readPiece(tokens: string[]): Piece {
  const found: number[] = [];
  let trailing: number | null = null;
  for (let i = 0; i < tokens.length; i++) {
    const n = readNumber(tokens, i);
    if (!n) continue;
    const unit = tokens[n.next];
    if (isLessThan(tokens, i)) {
      i = n.next - 1;
      continue;
    }
    if (MINUTE.has(unit)) found.push(n.value);
    else if (HOUR.has(unit)) {
      let minutes = n.value * 60;
      let at = n.next + 1;
      const off = takenOff(tokens, at);
      if (isTimeOfDay(tokens, i, at)) {
        // « à neuf heures moins dix »: the whole time of the day is skipped.
        i = (off ? off.next : (readNumber(tokens, at)?.next ?? at)) - 1;
        continue;
      }
      if (at >= tokens.length) trailing = n.value;
      else if (off) {
        i = off.next - 1;
        if (off.minutes !== null) found.push(minutes - off.minutes);
        continue;
      } else {
        const after = tokens[at] === "et" ? tokens[at + 1] : tokens[at];
        if (after === "demi" || after === "demie") minutes += 30;
        else if (after === "quart") minutes += 15;
        else {
          if (tokens[at] === "et") at++;
          const rest = readNumber(tokens, at);
          // « une heure dix », « deux heures trente », « une heure 10 minutes ».
          if (rest && !HOUR.has(tokens[rest.next] ?? "") && rest.value < 60) {
            minutes += rest.value;
            n.next = MINUTE.has(tokens[rest.next] ?? "") ? rest.next : rest.next - 1;
          }
        }
      }
      if (trailing === null) found.push(minutes);
    } else continue;
    i = n.next - 1;
  }
  return { found, trailing };
}

/**
 * Every distinct duration said in the text, in minutes. A number is never read across a full stop or a comma
 * (« j'en commande un. Vingt minutes » is 20, not 21), except to finish hours that the voice cut: « une heure, dix ».
 * « Une heure. Dix minutes. » can be 70 or two durations: both are returned, so that the caller says « unknown ».
 */
export function durationsSaid(text: string): number[] {
  const pieces = text.split(/[.,;:!?\n]+/).map((piece) =>
    ` ${norm(piece.replace(/(^|\s)à(?=\s)/gi, `$1${AT}`))} `
      .replace(/(\d+) ?h(?![a-z]) ?(\d+)?/g, " $1 heure $2 ")
      .replace(/(?:trois quarts|3 quarts) d heure/g, " 45 minutes ")
      .replace(/un quart d heure/g, " 15 minutes ")
      .replace(/demie? heure/g, " 30 minutes ")
      .split(" ")
      .filter(Boolean),
  );
  const found = new Set<number>();
  for (let p = 0; p < pieces.length; p++) {
    const { found: here, trailing } = readPiece(pieces[p]);
    for (const m of here) found.add(m);
    if (trailing === null) continue;
    const next = pieces[p + 1] ?? [];
    const off = takenOff(next, 0);
    if (off) {
      // « trois heures, moins le quart »: the voice cut the duration in two.
      if (off.minutes !== null) found.add(trailing * 60 - off.minutes);
      pieces[p + 1] = next.slice(off.next);
      continue;
    }
    const first = next[0] === "et" ? next[1] : next[0];
    if (first === "demi" || first === "demie") {
      found.add(trailing * 60 + 30);
      pieces[p + 1] = next.slice(next[0] === "et" ? 2 : 1);
      continue;
    }
    if (first === "quart") {
      found.add(trailing * 60 + 15);
      pieces[p + 1] = next.slice(next[0] === "et" ? 2 : 1);
      continue;
    }
    const n = readNumber(next, 0);
    if (n && n.value < 60 && !MINUTE.has(next[n.next] ?? "") && !HOUR.has(next[n.next] ?? "")) {
      // « deux heures, trente » : the voice cut the duration in two.
      found.add(trailing * 60 + n.value);
      pieces[p + 1] = next.slice(n.next);
      continue;
    }
    // Hours alone, or « une heure. Dix minutes. »: the next piece is read on its own, and both readings stay.
    found.add(trailing * 60);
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
