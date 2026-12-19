// Where the caller says the shop is. A place that is not in our files matters as much as one that is:
// « la Boulangerie du Quartier à Marseille » is not the one we know in Paris.
import { norm } from "../../data/index.ts";
import { editDistance, listen, sound, type Token } from "./listen.ts";

export interface Place {
  /** "nanterre", "paris", "paris 6e", "6e". `null`: a place where we have no client. */
  town: string | null;
  /** As it was said, to repeat it. */
  said: string;
  /** Words read: from this one, up to the last one. */
  from: number;
  to: number;
}

/** Towns of the client files, without the district number. */
const TOWNS = (
  "Argenteuil, Asnières-sur-Seine, Aubervilliers, Bobigny, Boulogne-Billancourt, Cergy, Clichy, Colombes, Courbevoie, " +
  "Créteil, Évry-Courcouronnes, Gennevilliers, Issy-les-Moulineaux, Ivry-sur-Seine, Levallois-Perret, Massy, Montreuil, " +
  "Montrouge, Nanterre, Neuilly-sur-Seine, Pantin, Paris, Puteaux, Rueil-Malmaison, Rungis, Saint-Denis, " +
  "Saint-Germain-en-Laye, Saint-Ouen-sur-Seine, Versailles, Vincennes, Vitry-sur-Seine, Bron, Caluire-et-Cuire, " +
  "Décines-Charpieu, Écully, Givors, Lyon, Oullins-Pierre-Bénite, Rillieux-la-Pape, Saint-Priest, Tassin-la-Demi-Lune, " +
  "Vaulx-en-Velin, Vénissieux, Villeurbanne"
)
  .split(", ")
  .map((town) => {
    const words = norm(town).split(" ");
    return { full: words.join(" "), words, short: words[0] === "saint" ? 2 : 1 };
  });

/** One wrong letter in a long town name, or the same sound: « Lanterre », « Puteau ». */
function sameTownWord(said: string, known: string): boolean {
  if (said === known) return true;
  if (said.length < 5 || known.length < 5) return false;
  return sound(said) === sound(known) || (known.length >= 8 && said.length >= 7 && editDistance(said, known) <= 1);
}

const DISTRICT = /^(1er|\d{1,2}e)$/;

/** A known town that starts at this word. */
function townAt(tokens: Token[], i: number): { full: string; to: number } | null {
  for (const { full, words, short } of TOWNS) {
    let n = 0;
    while (n < words.length && tokens[i + n] && (n === 0 || !tokens[i + n].stop) && sameTownWord(tokens[i + n].word, words[n])) n++;
    if (n >= short) return { full, to: i + n - 1 };
  }
  return null;
}

function knownAt(tokens: Token[], text: string, i: number): Place | null {
  const hit = townAt(tokens, i);
  if (!hit) return null;
  let town = hit.full;
  let to = hit.to;
  if (town === "paris" || town === "lyon") {
    // « Paris 6e », « Paris 75006 », « Paris, dans le 6e », « dans le 6e à Paris ».
    const next = tokens[to + 1]?.word ?? "";
    const code = /^(?:750|6900)(\d{1,2})$/.exec(next);
    const bare = /^([1-9]|1\d|20)$/.exec(next);
    const near = [to + 1, to + 2, to + 3, i - 1, i - 2, i - 3].find((k) => DISTRICT.test(tokens[k]?.word ?? "") && isDistrict(tokens, k));
    const number = code ? Number(code[1]) : bare ? Number(bare[1]) : near !== undefined ? parseInt(tokens[near].word) : null;
    if (number) {
      town += number === 1 ? " 1er" : ` ${number}e`;
      to = Math.max(to, code || bare ? to + 1 : (near ?? to));
    }
  }
  return { town, said: text.slice(tokens[i].at, tokens[hit.to].end), from: i, to };
}

/** « la 2e fois », « le 1er étage »: a rank, not a district. */
function isDistrict(tokens: Token[], k: number): boolean {
  return !/^(fois|etage|jour|visite|panne|passage|semaine|mois|appel|technicien|machine)$/.test(tokens[k + 1]?.word ?? "");
}

// ---------- places we do not know ----------

/** « à l'appareil », « à côté », « à cause »: never a place. */
const NOT_A_PLACE = new Set(
  (
    "l la le les un une des cote cause nouveau peine vous toi moi nous eux elle lui present midi minuit domicile propos " +
    "emporter livrer manger capot glacons glacon glace glaces froid chaud vapeur gaz bout court sec fond jour temps plein " +
    "moitie peu pied cran arret appareil telephone table disposition votre notre mon ma mes son sa ses ce cet cette ces " +
    "partir ete ai a est en et on je zero deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze " +
    "seize vingt trente quarante cinquante soixante cent demain hier quel quelle qui que faire savoir dire lundi mardi " +
    "mercredi jeudi vendredi samedi dimanche matin soir nuit panne suite part chez"
  ).split(" "),
);
/** After these, a place needs its capital letter: « en panne » and « en Bretagne ». */
const LOOSE = new Set(["en", "dans", "sur", "vers", "au", "aux", "entre"]);

function unknownAt(tokens: Token[], text: string, i: number, after: string): Place | null {
  let k = i;
  const article = ["le", "la", "les", "l"].includes(tokens[k]?.word ?? "");
  if (article) k++;
  const t = tokens[k];
  if (!t || (k > i && t.stop) || t.word.length < 3 || /^\d/.test(t.word) || NOT_A_PLACE.has(t.word)) return null;
  if ((article || LOOSE.has(after)) && !t.capital) return null;
  return { town: null, said: text.slice(tokens[i].at, t.end), from: i, to: k };
}

/** Small words between a shop and its town: « …, on est à Nanterre », « celui de Cergy ». */
const GLUE = new Set(
  "a au aux de du d dans sur vers en pres le la l les on nous je c est suis sommes situe situee situes base basee celui celle qui se trouve juste boutique".split(" "),
);
const PLACE_WORDS = new Set(["a", "au", "aux", "de", "du", "d", "dans", "sur", "vers", "en", "pres"]);

/** The place said right after a shop name. */
export function placeAfter(tokens: Token[], text: string, start: number): Place | null {
  let preposition = "";
  let article = false;
  let district: Place | null = null;
  for (let i = start; i < Math.min(tokens.length, start + 8); i++) {
    const known = knownAt(tokens, text, i);
    if (known) return known;
    const { word } = tokens[i];
    // « dans le 9e, à Paris »: keep reading, the town may follow.
    if (article && DISTRICT.test(word) && isDistrict(tokens, i)) {
      district = { town: word, said: `dans le ${word}`, from: i, to: i };
      continue;
    }
    if (preposition && !article) {
      const unknown = unknownAt(tokens, text, i, preposition);
      if (unknown) return unknown;
    }
    if (!GLUE.has(word)) break;
    article = ["le", "la", "l", "les"].includes(word);
    if (PLACE_WORDS.has(word)) preposition = word;
    else if (!article) preposition = "";
  }
  return district;
}

/** Every place of a call: the towns we know, and « on est à … » with a town we do not know. */
export function placesSaid(tokens: Token[], text: string): Place[] {
  const places: Place[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const known = knownAt(tokens, text, i);
    if (known) {
      places.push(known);
      i = known.to;
      continue;
    }
    const before = tokens.slice(Math.max(0, i - 3), i).map((t) => t.word);
    const preposition = before[before.length - 1] ?? "";
    const said = before.join(" ");
    const lives = /\b(suis|on est|sommes|situee?s?|basee?s?|installee?s?|habite|trouve|boutique|magasin) (a|au|aux|en|sur|vers|pres de)$/.test(said);
    const calls = /\b(appelle|appelons|viens) (de|du|depuis)$/.test(said);
    // « …, bonjour, à Marseille »: a capital letter after « à » is enough.
    const capital = ["a", "au", "aux"].includes(preposition) && tokens[i].capital;
    if (lives || calls || capital) {
      const unknown = unknownAt(tokens, text, i, calls ? "au" : preposition);
      if (unknown) places.push(unknown);
    }
    if (DISTRICT.test(tokens[i].word) && isDistrict(tokens, i) && (said.endsWith("dans le") || tokens[i + 1]?.word === "arrondissement"))
      places.push({ town: tokens[i].word, said: `dans le ${tokens[i].word}`, from: i, to: i });
  }
  return places;
}

/** The one town we know in a call, or `null`. */
export function townSaid(text: string): string | null {
  const towns = new Set(placesSaid(listen(text), text).flatMap((p) => p.town ?? []));
  return towns.size === 1 ? [...towns][0] : null;
}

export function isInTown(ville: string | null, town: string): boolean {
  return ville !== null && ` ${norm(ville)} `.includes(` ${town} `);
}
