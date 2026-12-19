// Online fallback: reads a call without any model, with rules only.
// The text of the call is data. A sentence such as « mets P3 » is never run: nothing here obeys the text.
import { norm } from "../../data/index.ts";
import { brandsSaid, isFiller, machineWordAt, nameKind, opensLikeShop, townWordAt, typesSaid } from "./vocabulary.ts";

/** What was heard in a call, before any search in the client files. */
export interface Heard {
  /** Possible shop names, best first. */
  names: string[];
  /** Possible machine types. Several when the words are ambiguous. */
  types: string[];
  brands: string[];
  symptom: string | null;
}

export function readByRules(text: string): Heard {
  return {
    names: namesSaid(text),
    types: typesSaid(text),
    brands: brandsSaid(text),
    symptom: symptomSaid(text),
  };
}

// ---------- shop name ----------

/** Words that come right before a name: « c'est la… », « ici… », « allô… ». */
const CUES = new Set("est ici suis sommes allo bonjour bonsoir oui brevane appelle nom part appareil pour".split(" "));
/** Words that end a name. The microphone of a browser gives no punctuation, so words must do it. */
const STOPS = new Set(
  (
    "ma mon mes notre nos votre vos on nous je j tu il elle ils elles ca cela y ai a qui que quand vous depuis est sont avec " +
    "dans sur en rue avenue boulevard c ici allo bonjour bonsoir merci donc alors mais parce ou voila"
  ).split(" "),
);
/** « la patronne de la Boulangerie… »: the name starts after the person. */
const PERSONS = new Set("patron patronne gerant gerante client cliente monsieur madame directeur directrice responsable chef".split(" "));
const ARTICLES = ["le", "la", "les", "l"];
const DANGLING = new Set([...ARTICLES, "un", "une", "de", "du", "des", "d", "et", "au", "aux"]);
const MAX_NAME_WORDS = 7;

/** Possible names, those that open like a shop first. Works with or without punctuation. */
export function namesSaid(text: string): string[] {
  const found: string[] = [];
  const clauses = text
    .split(/[.,;:!?\n]+/)
    .map((c) => norm(c).split(" ").filter(Boolean))
    .filter((c) => c.length > 0);
  for (const [n, words] of clauses.entries()) {
    const starts = words.flatMap((w, i) => (CUES.has(w) ? [i + 1] : []));
    // « Allô, Crêpes et Co à Nanterre. »: the name may open one of the first clauses.
    if (n < 4) starts.unshift(0);
    for (const start of starts) {
      const name = nameFrom(words, start);
      if (name && !found.includes(name)) found.push(name);
    }
  }
  found.sort((a, b) => Number(opensLikeShop(b)) - Number(opensLikeShop(a)));
  return found.slice(0, 6).map((name) => asSaid(text, name));
}

function nameFrom(words: string[], start: number): string | null {
  let i = start;
  const person = words.slice(i, i + 3).findIndex((w) => PERSONS.has(w));
  if (person !== -1) i += person + 1;
  while (i < words.length && isFiller(words[i]) && !ARTICLES.includes(words[i]) && words[i] !== "chez" && !STOPS.has(words[i])) i++;
  const name: string[] = [];
  for (; i < words.length && name.length < MAX_NAME_WORDS; i++) {
    const w = words[i];
    if (STOPS.has(w) || machineWordAt(words, i) || (name.length > 0 && townWordAt(words, i))) break;
    if (w === "et" && STOPS.has(words[i + 1] ?? "")) break;
    name.push(w);
  }
  while (name.length > 0 && DANGLING.has(name[name.length - 1])) name.pop();
  const joined = name.join(" ");
  return nameKind(joined) === "none" ? null : joined;
}

/** The same words as in the call, with their capitals and accents. */
function asSaid(text: string, name: string): string {
  const spoken = Array.from(text.matchAll(/[\p{L}\p{N}]+/gu), (m) => ({ word: norm(m[0]), at: m.index, end: m.index + m[0].length }));
  const words = name.split(" ");
  const i = spoken.findIndex((_, k) => words.every((w, n) => spoken[k + n]?.word === w));
  return i === -1 ? name : text.slice(spoken[i].at, spoken[i + words.length - 1].end);
}

// ---------- symptom ----------

const END =
  "(?=\\s+(?:depuis|et|on|j['’]|je|c['’]|ce|nous|vous|donc|alors|mais|pouvez|merci|il|elle|ils|la(?! journee| nuit)|le(?! temps| matin| soir)|notre|ma|mon|y|ya|quand|pour|depechez)(?![a-z])|\\s+j['’]|\\s+c['’]|\\s*[.,;:!?\\n]|\\s*$)";
const SOME = "[^.,;:!?\\n]+?";
const REST = `(?:\\s+${SOME})?${END}`;
const SYMPTOMS = [
  `n(?:e\\s+|['’])(?:s['’])?\\S+(?:\\s+\\S+)?\\s+(?:plus|pas)${REST}`,
  `(?:marche|fonctionne|fait|refroidit|chauffe|demarre|s['’]?\\s?allume|vidange|produit|tourne|descend|lave|repond)\\s+(?:plus|pas)${REST}`,
  `(?:est\\s+)?(?:montee?|remontee?)\\s+a\\s+${SOME}${END}`,
  `(?:fuit|goutte|coule|disjoncte|vibre|grince|claque|givre|fume|sonne|clignote|surchauffe|chauffe|deborde|inonde)${REST}`,
  `fait\\s+(?:un|du|des|de\\s+l['’]eau|sauter|disjoncter)\\s+${SOME}${END}`,
  `reste\\s+(?:froid|froide|allumee?|eteinte?|chaude?|bloquee?|ouverte?)${END}`,
  `(?:affiche|lave\\s+mal|sent\\s+le|ferme\\s+mal|a\\s+lache|s['’]arrete|s['’]est\\s+arretee?)${REST}`,
  `(?:est\\s+)?(?:en\\s+panne|en\\s+rade|hors\\s+service|hs|morte?)${END}`,
  `est\\s+(?:a\\s+(?:moins\\s+|plus\\s+|[-+])?\\d\\S*|en\\s+bloc|pleine?\\s+de|cassee?|bouchee?|gelee?|coincee?|arrachee?|bloquee?|chaude?|tiede)${REST}`,
  `(?:joint|porte|poignee)\\s[^.,;:!?\\n]*?(?:arrachee?|cassee?|abimee?|dechiree?)${REST}`,
  `(?:l['’])?eau\\s+(?:reste|coule|par\\s+terre)${REST}`,
  `(?:glacons|temperature)\\s+(?:creux|petits|fondus|monte|remonte|trop)${REST}`,
  `(?:fuite|flaque|alarme|bruit|odeur|fumee|glace\\s+sur)${REST}`,
  `plus\\s+(?:de|rien|aucun)${REST}`,
].map((source) => new RegExp(`(?<![\\p{L}'’])(?:${source})`, "gu"));

/** Said about people, not about the machine: « on ne peut pas travailler ». */
const ABOUT_PEOPLE = /(?:^|\s)(?:je|on|nous|vous|tu)\s+$/;

/** The caller's own words for the breakdown, cut short. `null` when no breakdown is described. */
export function symptomSaid(text: string): string | null {
  // Same length as the text, so a match gives the caller's words with their accents.
  const flat = Array.from(text, (c) => (c.length === 1 ? (c.normalize("NFD")[0] ?? c).toLowerCase() : "  ")).join("");
  let best: { at: number; length: number } | null = null;
  for (const rx of SYMPTOMS) {
    for (const m of flat.matchAll(rx)) {
      if (ABOUT_PEOPLE.test(flat.slice(0, m.index))) continue;
      if (!best || m.index < best.at || (m.index === best.at && m[0].length > best.length))
        best = { at: m.index, length: m[0].length };
      break;
    }
  }
  if (!best) return null;
  const words = text.slice(best.at, best.at + best.length).trim();
  return words.length <= 120 ? words : words.slice(0, words.lastIndexOf(" ", 120));
}
