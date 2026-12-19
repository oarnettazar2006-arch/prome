// Words callers use, taken from the symptoms written by Brévane over 24 months of visits.
// Every word is compared after `plain()`: lower case, no accents, single spaces.
import { norm } from "../../data/index.ts";
import { editDistance, sound } from "./listen.ts";

export { editDistance };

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
  ["congelateurs", [COLD_NEGATIVE]],
  ["congelateur", [COLD_NEGATIVE]],
  ["congelo", [COLD_NEGATIVE]],
  ["congel", [COLD_NEGATIVE]],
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
  ["frigos", [FRIDGE]],
  ["frigo", [FRIDGE]],
  ["vitrines", ["Vitrine réfrigérée"]],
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
  ["fours", ["Four mixte"]],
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

const ANY_MACHINE = [...TYPE_WORDS, ...WEAK_TYPE_WORDS].map(([word]) => word).join("|");
/** « à côté du four », « ce n'est pas la hotte », « l'autre frigo »: not the machine of this call. */
const ANOTHER_MACHINE = new RegExp(
  `\\b(?:(?:a cote|pres|en face|au dessus|au dessous|derriere|comme) (?:de |du |des |d )?|pas |l autre |un autre |une autre )(?:la |le |l |les |mon |ma |notre |votre |autre )*(?:${ANY_MACHINE})\\b`,
  "g",
);

/** Machine types said in a call. Several when the words are ambiguous, none when nothing was said. */
export function typesSaid(text: string): string[] {
  // « Frigo Nord » is the brand Frigonord, not a fridge.
  const t = plain(text).replaceAll(" frigo nord ", " frigonord ").replace(ANOTHER_MACHINE, ";");
  // « Le lave-vaisselle, enfin non, la machine à glaçons »: the last one counts.
  const parts = t.split(/ (?:enfin non|non pardon|pardon|je veux dire|je voulais dire|plutot)(?= )/).map((part) => `${part} `);
  const strong = parts.map((part) => scan(part, TYPE_WORDS)).filter((types) => types.length > 0);
  return strong.length > 0 ? strong[strong.length - 1] : scan(t, WEAK_TYPE_WORDS);
}

/** True when a machine word starts at this position of a list of words. */
export function machineWordAt(words: string[], i: number): boolean {
  const rest = ` ${words.slice(i, i + 4).join(" ")} `;
  return TYPE_WORDS.some(([word]) => rest.startsWith(` ${word} `));
}

// ---------- brands ----------

/** Said in half of the calls about ice machines: never a misspelled « Glacéo ». */
const ICE_WORD = /^(glace|glaces|glacons?|glacer|glacees?)$/;
/** « machine à glaçons Glacée », « glacé haut »: how a transcription writes Glacéo. */
const GLACEO_MISHEARD = /\bglace(e|es|s)? (et )?(haut|eau|o|oh|os)\b|\b(glacons?|glaces?|marque) glacee?\b/;

/** Single words and pairs of words: the transcription may cut « Frigonord » in two. */
function spokenUnits(text: string): string[] {
  const words = norm(text.replace(/œ/g, "oe")).replace(GLACEO_MISHEARD, " glaceo ").split(/ +/);
  // « plus de glace à Nanterre »: "glace" and "à" glued together would read as the brand.
  const pairs = words.slice(1).flatMap((w, i) => (ICE_WORD.test(words[i]) ? [] : [words[i] + w]));
  return [...words, ...pairs].filter((w) => w.length >= 5 && w.length <= 14 && !ICE_WORD.test(w));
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

// ---------- names ----------

export type NameKind = "none" | "trade" | "proper";

/**
 * What a heard name is worth.
 * "none": nobody in particular (« le commerce », « mon hôtel », a brand, a machine).
 * "trade": only trade words, « Café du Commerce ».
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

/** A name that opens like a shop: « Boulangerie… », « le Bistrot… », « Chez… ». */
export const opensLikeShop = (name: string): boolean =>
  norm(name)
    .split(" ")
    .slice(0, 2)
    .some((w) => TRADE.has(w) || w === "chez");
