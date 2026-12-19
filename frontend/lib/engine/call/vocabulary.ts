// Words callers use, taken from the symptoms written by Brévane over 24 months of visits.
// Every word is compared after `plain()`: lower case, no accents, single spaces.
import { norm } from "../../data/index.ts";

export const COLD_POSITIVE = "Chambre froide positive";
export const COLD_NEGATIVE = "Chambre froide négative";
const ICE_MACHINE = "Machine à glaçons";
const FRIDGE = "Armoire réfrigérée";
const COLD_TABLE = "Saladette / table réfrigérée";
const DISHWASHER = "Lave-vaisselle à capot";
const COOLING_UNIT = "Groupe de condensation";
const STOVE = "Fourneau / plaque";
const HOOD = "Hotte d'extraction";

type WordList = [word: string, types: string[]][];

/** Spoken word -> machine types it may mean. Read in this order: the longest words come first. */
const TYPE_WORDS: WordList = [
  ["chambre froide negative", [COLD_NEGATIVE]],
  ["chambre negative", [COLD_NEGATIVE]],
  ["chambre froide positive", [COLD_POSITIVE]],
  ["chambre positive", [COLD_POSITIVE]],
  ["chambre froide", [COLD_POSITIVE, COLD_NEGATIVE]],
  ["congelateur", [COLD_NEGATIVE]],
  ["cf negative", [COLD_NEGATIVE]],
  ["cf neg", [COLD_NEGATIVE]],
  ["cf positive", [COLD_POSITIVE]],
  ["machine a glacons", [ICE_MACHINE]],
  ["machine a glacon", [ICE_MACHINE]],
  ["machine a glaces", [ICE_MACHINE]],
  ["machine a glace", [ICE_MACHINE]],
  ["armoire refrigeree", [FRIDGE]],
  ["armoire positive", [FRIDGE]],
  ["armoire froide", [FRIDGE]],
  ["frigidaire", [FRIDGE]],
  ["frigo", [FRIDGE]],
  ["vitrine", ["Vitrine réfrigérée"]],
  ["table refrigeree", [COLD_TABLE]],
  ["tour refrigere", [COLD_TABLE]],
  ["table froide", [COLD_TABLE]],
  ["saladette", [COLD_TABLE]],
  ["cellule", ["Cellule de refroidissement"]],
  ["lave vaisselle", [DISHWASHER]],
  ["plonge", [DISHWASHER]],
  ["groupe de condensation", [COOLING_UNIT]],
  ["groupe sur le toit", [COOLING_UNIT]],
  ["groupe froid", [COOLING_UNIT]],
  ["four", ["Four mixte"]],
  ["fourneau", [STOVE]],
  ["piano", [STOVE]],
  ["plaques", [STOVE]],
  ["plaque", [STOVE]],
  ["hotte", [HOOD]],
  ["extraction", [HOOD]],
];
/** Read only when no word above was said: « on n'a plus de glaçons ». */
const WEAK_TYPE_WORDS: WordList = [
  ["glacons", [ICE_MACHINE]],
  ["glacon", [ICE_MACHINE]],
  ["armoire", [FRIDGE]],
  ["vaisselle", [DISHWASHER]],
];

const BRANDS = ["Frigonord", "Glacéo", "Inoxa", "Kalda", "Polarys", "Thermaline", "Vulcane"];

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
    const full = norm(town);
    const [first, second] = full.split(" ");
    return { full, short: first === "saint" ? `${first} ${second}` : first };
  });

/** Words around a name that are never part of it. */
const FILLER = new Set(
  (
    "le la les l du de des d un une au aux chez et a mon ma mes notre nos votre vos ce cet cette c est je suis ici bonjour " +
    "bonsoir allo oui non merci monsieur madame patron patronne gerant gerante client cliente appelant inconnu inconnue"
  ).split(" "),
);
/** Trade words: alone, they name no one. « Le commerce » is nobody. « Café du Commerce » is somebody. */
const TRADE = new Set(
  (
    "commerce commerces restaurant resto boulangerie boulanger patisserie patissier hotel hotels magasin boutique bar cafe " +
    "brasserie bistrot snack traiteur cantine cuisine etablissement entreprise societe laboratoire labo epicerie superette " +
    "auberge comptoir marche ecole mairie hopital maison atelier service depannage depanneur technicien brevane"
  ).split(" "),
);

/** Words kept apart by spaces, so " four " never matches « fourniture ». */
export function plain(text: string): string {
  return ` ${norm(text)} `;
}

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

// ---------- machines ----------

function scan(text: string, list: WordList): string[] {
  let rest = text;
  const found: string[] = [];
  for (const [word, types] of list) {
    if (!rest.includes(` ${word} `)) continue;
    rest = rest.replaceAll(` ${word} `, " ; ");
    for (const t of types) if (!found.includes(t)) found.push(t);
  }
  return found;
}

/** Machine types said in a call. Several when the words are ambiguous, none when nothing was said. */
export function typesSaid(text: string): string[] {
  // « Frigo Nord » is the brand Frigonord, not a fridge.
  const t = plain(text).replaceAll(" frigo nord ", " frigonord ");
  const strong = scan(t, TYPE_WORDS);
  return strong.length > 0 ? strong : scan(t, WEAK_TYPE_WORDS);
}

/** True when a machine word starts at this position of a list of words. */
export function machineWordAt(words: string[], i: number): boolean {
  const rest = ` ${words.slice(i, i + 4).join(" ")} `;
  return TYPE_WORDS.some(([word]) => rest.startsWith(` ${word} `));
}

// ---------- brands ----------

/** Same sound, different spelling on the phone: Polaris and Polarys, Glasseo and Glacéo. */
function sound(word: string): string {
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

/** Said in half of the calls about ice machines: never a misspelled « Glacéo ». */
const ICE_WORD = /^(glace|glaces|glacons?|glacer|glacees?)$/;
/** « machine à glaçons Glacée », « glacé haut »: how a transcription writes Glacéo. */
const GLACEO_MISHEARD = /\bglace(e|es|s)? (et )?(haut|eau|o|oh|os)\b|\b(glacons?|glaces?|marque) glacee?\b/;

/** Single words and pairs of words: the transcription may cut « Frigonord » in two. */
function spokenUnits(text: string): string[] {
  const words = norm(text.replace(/œ/g, "oe")).replace(GLACEO_MISHEARD, " glaceo ").split(/ +/);
  return [...words, ...words.slice(1).map((w, i) => words[i] + w)].filter((w) => w.length >= 5 && !ICE_WORD.test(w));
}

/** Brands said in a call, even misspelled by the transcription. */
export function brandsSaid(text: string): string[] {
  const units = spokenUnits(text);
  return BRANDS.filter((brand) => {
    const b = norm(brand);
    return units.some((u) => u === b || sound(u) === sound(b) || (b.length >= 6 && u[0] === b[0] && editDistance(u, b) <= 1));
  });
}

/** A brand proposed by the model counts only if something close to it was really said. */
export function brandAlmostSaid(text: string, brand: string): boolean {
  const b = sound(norm(brand));
  return spokenUnits(text).some((u) => editDistance(sound(u), b) <= 1);
}

// ---------- towns ----------

const ORDINALS =
  "premier deuxieme troisieme quatrieme cinquieme sixieme septieme huitieme neuvieme dixieme onzieme douzieme treizieme quatorzieme quinzieme seizieme dix-septieme dix-huitieme dix-neuvieme vingtieme"
    .split(" ")
    .map((w, i) => ({ word: w.replace("-", " "), short: i === 0 ? "1er" : `${i + 1}e` }))
    .reverse();

/** A town said in a call: "paris", "paris 6e", "6e", "nanterre". `null` when none was said. */
export function townSaid(text: string): string | null {
  let t = plain(text);
  for (const { word, short } of ORDINALS) t = t.replaceAll(` ${word} `, ` ${short} `);
  t = t.replace(/\b(\d{1,2}) ?(?:eme|ieme)\b/g, "$1e").replace(/\b1 er\b/g, "1er");
  const district = (d: string) => (/^\d+$/.test(d) ? (d === "1" ? "1er" : `${d}e`) : d);

  // « à Lanterre »: one wrong letter in a town said after « à » is still that town.
  const afterA = Array.from(t.matchAll(/(?<= a )\w{6,}/g), (m) => m[0]);
  const town =
    TOWNS.find(({ short }) => t.includes(` ${short} `)) ??
    TOWNS.find(({ short }) => short.length >= 6 && afterA.some((w) => editDistance(w, short) <= 1));
  if (!town) {
    const alone = /\bdans le (1er|\d{1,2}e)\b/.exec(t) ?? /\b(1er|\d{1,2}e) arrondissement\b/.exec(t);
    return alone ? alone[1] : null;
  }
  if (town.full !== "paris" && town.full !== "lyon") return town.full;
  const near = new RegExp(`\\b${town.full} (?:dans le )?(1er|\\d{1,2}e?)\\b`).exec(t) ?? /\bdans le (1er|\d{1,2}e)\b/.exec(t);
  return near ? `${town.full} ${district(near[1])}` : town.full;
}

export function isInTown(ville: string | null, said: string): boolean {
  return ville !== null && plain(ville).includes(` ${said} `);
}

/** Position of a town name in a list of words: « Crêpes et Co à Nanterre » stops before « à ». */
export function townWordAt(words: string[], i: number): boolean {
  const rest = ` ${words.slice(i, i + 2).join(" ")} `;
  return TOWNS.some(({ short }) => rest.startsWith(` ${short} `));
}

// ---------- names ----------

export type NameKind = "none" | "trade" | "proper";

/**
 * What a heard name is worth.
 * "none": nobody in particular (« le commerce », « mon hôtel », a brand, a machine).
 * "trade": only trade words (« Café du Commerce »): the exact name must exist.
 */
export function nameKind(name: string): NameKind {
  if (brandsSaid(name).length > 0 || scan(plain(name), TYPE_WORDS).length > 0) return "none";
  const words = norm(name)
    .split(" ")
    .filter((w) => w !== "" && !FILLER.has(w));
  if (words.length === 0) return "none";
  if (words.some((w) => !TRADE.has(w))) return "proper";
  return new Set(words).size > 1 ? "trade" : "none";
}

export const isFiller = (word: string): boolean => FILLER.has(word);
export const isTrade = (word: string): boolean => TRADE.has(word);

/** A name that opens like a shop: « Boulangerie… », « le Bistrot… », « Chez… ». */
export const opensLikeShop = (name: string): boolean =>
  norm(name)
    .split(" ")
    .slice(0, 2)
    .some((w) => TRADE.has(w) || w === "chez");
