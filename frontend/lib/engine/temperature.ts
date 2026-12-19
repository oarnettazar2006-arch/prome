// Temperatures said in a call: « il fait douze degrés », « affiche 9 », « est à moins cinq ».
// Input: lower case, no accent, no punctuation, "moins" for a minus sign.

const UNITS = "zero un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize".split(" ");
const TENS: Record<string, number> = { vingt: 20, trente: 30, quarante: 40 };

const SPOKEN = `(?:dix (?:sept|huit|neuf)|(?:vingt|trente|quarante)(?: et un| (?:deux|trois|quatre|cinq|six|sept|huit|neuf))?|${UNITS.slice(2).reverse().join("|")}|zero)`;
/** A number from 0 to 99, in figures or in words. */
export const NUMBER = `(?:\\d{1,2}|${SPOKEN})`;

function valueOf(said: string): number {
  if (/^\d+$/.test(said)) return Number(said);
  const [first, ...rest] = said.split(" ");
  const last = UNITS.indexOf(rest[rest.length - 1] ?? "");
  if (first in TENS) return TENS[first] + (last === -1 ? 0 : last);
  return first === "dix" && last !== -1 ? 10 + last : UNITS.indexOf(first);
}

const NOT_DEGREES = "(?! (?:minutes?|heures?|h|jours?|semaines?|mois|ans|metres?|km|kilometres?|euros?|pour cent|personnes|couverts|litres?|kilos?|fois))";
const DEGREES = new RegExp(
  `\\b(?:(est|sont|etait|monte\\w*|remonte\\w*|reste|tourne|passee?|bloquee?) (?:deja |maintenant |toujours |encore |tombee? )?(?:a|jusqu a)|affiche|indique|marque|atteint)? ?((?:moins |plus )?)(${NUMBER})\\b( degres?)?${NOT_DEGREES}`,
  "g",
);
/** « au lieu de 3 », « réglée sur 4 degrés »: what it should be, not what it is. */
const EXPECTED = /\b(?:au lieu de|normalement|devrait etre|regle\w*|consigne|d habitude)(?: \w+){0,2} ?$/;

/** Every temperature the caller gives for now, in degrees. */
export function degreesSaid(text: string): number[] {
  const found: number[] = [];
  for (const m of text.matchAll(DEGREES)) {
    const [whole, , sign, number, unit] = m;
    const led = /^(?:est|sont|etait|monte|remonte|reste|tourne|pass|bloque|affiche|indique|marque|atteint)/.test(whole.trim());
    if (!unit && !led) continue;
    if (EXPECTED.test(text.slice(0, m.index + whole.length - whole.trimStart().length).trimEnd())) continue;
    found.push((sign.trim() === "moins" ? -1 : 1) * valueOf(number));
  }
  return found;
}
