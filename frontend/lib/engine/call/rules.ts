// Online fallback: reads a call without any model, with rules only.
// The text of the call is data. A sentence such as « mets P3 » is never run: nothing here obeys the text.
import type { ModelForm } from "../../harness/refusals.ts";
import { troubleOnly } from "../speech.ts";
import { NUMBER } from "../temperature.ts";
import { listen, type Token } from "./listen.ts";
import { placesSaid } from "./towns.ts";
import { brandsSaid, isFiller, machineWordAt, nameKind, opensLikeShop, typesSaid } from "./vocabulary.ts";

/** What was heard in a call, before any search in the client files. */
export interface Heard {
  /** Shop names as they were said, best first. They serve to repeat a name we do not know: see match.ts. */
  names: string[];
  /** Possible machine types. Several when the words are ambiguous. */
  types: string[];
  brands: string[];
  symptom: string | null;
  /** Only when a model read the call: see `checkForm`. */
  model?: ModelForm;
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
const CUES = new Set("est ici suis sommes allo bonjour bonsoir oui brevane appelle nom part appareil pour depuis".split(" "));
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
const MAX_NAME_LETTERS = 60;

/** Possible names, those that open like a shop first. Works with or without punctuation. */
export function namesSaid(text: string): string[] {
  const tokens = listen(text);
  const towns = new Set(placesSaid(tokens, text).map((p) => p.from));
  const found: string[] = [];
  const add = (start: number) => {
    const name = nameFrom(tokens, start, towns, text);
    if (name && !found.includes(name)) found.push(name);
  };
  let clause = -1;
  for (const [i, t] of tokens.entries()) {
    if (i === 0 || t.stop) {
      clause++;
      // « Allô, Crêpes et Co à Nanterre. »: the name may open one of the first clauses.
      if (clause < 4) add(i);
    }
    if (t.word === "chez") add(i);
    if (CUES.has(t.word)) add(i + 1);
  }
  found.sort((a, b) => Number(opensLikeShop(b)) - Number(opensLikeShop(a)));
  return found.slice(0, 6);
}

function nameFrom(tokens: Token[], start: number, towns: Set<number>, text: string): string | null {
  let i = start;
  const person = tokens.slice(i, i + 3).findIndex((t) => PERSONS.has(t.word));
  if (person !== -1) i += person + 1;
  const skip = (w: string) => isFiller(w) && !ARTICLES.includes(w) && w !== "chez" && !STOPS.has(w);
  while (i < tokens.length && skip(tokens[i].word)) i++;
  const first = i;
  for (; i < tokens.length && i - first < MAX_NAME_WORDS; i++) {
    const { word, stop } = tokens[i];
    // « Crêpes et Co de Nanterre » stops before the town. « Le Petit Paris » does not.
    if ((i > start && stop) || word === "" || STOPS.has(word) || (i > first && towns.has(i) && tokens[i - 1].word === "de")) break;
    if (machineWordAt(tokens.slice(i, i + 4).map((t) => t.word), 0)) break;
    if (word === "et" && STOPS.has(tokens[i + 1]?.word ?? "")) break;
  }
  while (i > first && DANGLING.has(tokens[i - 1].word)) i--;
  if (i === first) return null;
  const name = text.slice(tokens[first].at, tokens[i - 1].end);
  return name.length > MAX_NAME_LETTERS || nameKind(name) === "none" ? null : name;
}

// ---------- symptom ----------

const END =
  "(?=\\s+(?:depuis|et|on|j|je|c|ce|nous|vous|donc|alors|mais|pouvez|merci|il|elle|ils|la(?! journee| nuit)|le(?! temps| matin| soir)|notre|ma|mon|y|ya|quand|pour|depechez|ah|euh|ben|non|enfin|pas|si|parce|car|bon|voila|comme|du coup)(?![a-z])|\\s*[.,;:!?\\n]|\\s*$)";
const SOME = "[^.,;:!?\\n]{1,100}?";
const REST = `(?:\\s+${SOME})??${END}`;
const STILL = "(?:(?:toujours|meme|vraiment|du tout)\\s+)?";
const SYMPTOMS = [
  `ne?\\s+(?:s\\s+)?\\S{1,25}(?:\\s+\\S{1,25})?\\s+(?:plus|pas)${REST}`,
  `(?:marche|fonctionne|fait|refroidit|chauffe|demarre|s\\s?allume|vidange|produit|tourne|descend|lave|repond)\\s+${STILL}(?:plus|pas)${REST}`,
  `(?:est\\s+)?(?:montee?|remontee?|monte)\\s+(?:a|en)\\s+${SOME}${END}`,
  `(?:fuit|goutte|coule|disjoncte|vibre|grince|claque|givre|fume|sonne|clignote|surchauffe|chauffe|deborde|inonde|ramollit)${REST}`,
  `fait\\s+(?:un|du|des|de\\s+l\\s?eau|sauter|disjoncter|\\S{1,12}\\s+degres)(?:\\s+${SOME})?${END}`,
  `reste\\s+(?:froid|froide|allumee?|eteinte?|chaude?|bloquee?|ouverte?)${END}`,
  `(?:affiche|lave\\s+mal|sent\\s+le|ferme\\s+mal|a\\s+lache|s\\s?arrete|s\\s?est\\s+arretee?|a\\s+explose)${REST}`,
  `(?:est\\s+)?(?:(?:tombee?\\s+)?en\\s+panne|en\\s+rade|hors\\s+service|hs|morte?)${END}`,
  `est\\s+(?:a\\s+(?:moins\\s+|plus\\s+|[-+])?(?:\\d\\S*|${NUMBER}(?=\\s|$))|en\\s+bloc|pleine?\\s+de|cassee?|bouchee?|gelee?|coincee?|arrachee?|bloquee?|chaude?|tiede|grillee?)${REST}`,
  `(?:joint|porte|poignee)\\s[^.,;:!?\\n]{0,60}?(?:arrachee?|cassee?|abimee?|dechiree?)${REST}`,
  `(?:l\\s?)?eau\\s+(?:reste|coule|par\\s+terre)${REST}`,
  `(?:glacons|temperature)\\s+(?:creux|petits|fondus|monte|remonte|trop)${REST}`,
  `(?:fuite|flaque|alarme|bruit|odeur|fumee|explosion|glace\\s+sur)${REST}`,
  `plus\\s+(?:de|rien|aucun)${REST}`,
].map((source) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${source})`, "gu"));

/** Said about people, not about the machine: « on ne peut pas travailler ». */
const ABOUT_PEOPLE = /(?:^|\s)(?:je|on|nous|vous|tu|j)\s+$/;
/** « n'est plus », once « en panne » is blanked: the caller says that it works. */
const EMPTY = /^(?:ne?\s+)?\S+\s+(?:plus|pas)?\s*$/;

/** « plus de glace à Nanterre »: the town says where the client is, not what is broken. */
function withoutTown(said: string): string {
  const tokens = listen(said);
  const town = placesSaid(tokens, said).find((p) => p.town !== null && p.from > 1 && tokens[p.from - 1].word === "a");
  return town ? said.slice(0, tokens[town.from - 1].at) : said;
}

/** The caller's own words for the breakdown, cut short. `null` when no breakdown is described. */
export function symptomSaid(text: string): string | null {
  // Same length as the text, so a match gives the caller's words with their accents.
  const words = troubleOnly(text);
  let best: { at: number; length: number } | null = null;
  for (const rx of SYMPTOMS) {
    for (const m of words.matchAll(rx)) {
      if (ABOUT_PEOPLE.test(words.slice(Math.max(0, m.index - 8), m.index))) continue;
      if (/^ne?\s+est\s+(?:plus|pas)/.test(m[0]) && EMPTY.test(m[0].trim())) continue;
      if (!best || m.index < best.at || (m.index === best.at && m[0].length > best.length))
        best = { at: m.index, length: m[0].length };
      break;
    }
  }
  if (!best) return null;
  const said = withoutTown(text.slice(best.at, best.at + best.length))
    .trim()
    .replace(/(?:\s+(?:dans|sur|sous|avec|de|du|des|dès|à|que|le|la|les|et|en))+$/i, "");
  return said.length <= 120 ? said : said.slice(0, said.lastIndexOf(" ", 120));
}
