// Finds the shops of our client files in the words of a call.
// A shop is recognised by its whole name: « Café Express » is not « Wok Express »,
// and « Hôtel Mercure » is not « Hôtel Mercure-Nord ». A name cut short is a question, not a client.
import { getClients, getMachinesOfClient, norm } from "../../data/index.ts";
import type { Client } from "../../data/index.ts";
import { shared } from "../../shared.ts";
import { distance, usual, type Token } from "./listen.ts";
import { placeAfter, STREETS, type Place } from "./towns.ts";
import { machineWordAt } from "./vocabulary.ts";

export interface Shop {
  client: Client;
  /** Words of the name, without articles, town nor branch number: ["crepes", "co"]. */
  name: string[];
  /** "sud 50" for « Crêpes & Co Sud 50 », or `null` for the shop that has the plain name. */
  branch: string | null;
}

interface Directory {
  /** Every shop that carries a name. */
  byName: Map<string, Shop[]>;
  /** Names, by their first word. */
  byFirst: Map<string, string[][]>;
}

/** What a shop does. Alone, these words name no one. */
const TRADES = new Set(
  (
    "boulangerie patisserie hotel hotels bar cafe brasserie brasseries bistrot restaurant snack maison traiteur superette " +
    "epicerie auberge comptoir zinc fournil atelier marche primeur table pain self cantine laboratoire cuisine centrale " +
    "entreprise grand petit commerce magasin"
  ).split(" "),
);
/** Own names that many shops could carry: « Café Express » tells nothing about « Épicerie Express ». */
const COMMON_NAMES = new Set(
  (
    "express centre square mairie commerce gare marche quartier sports coin port amis parc eglise theatre canal halles terminus " +
    "fraicheur saveurs delices evenements partage gastronomie artistes gourmand dore carre antan lumiere voyageurs royal saint"
  ).split(" "),
);
/** Between two words of a name: « Boulangerie du Quartier », « Crêpes et Co ». */
const LINKS = new Set("le la les l du de des d au aux et and n en".split(" "));
/** Written in our files, often not said. */
const OPTIONAL = new Set(["snack", "chez", "a"]);
const BRANCH = /^(sud|nord|gare|centre|bis|ii)$/;

function readShop(client: Client): Shop | null {
  let said = norm(client.nom).replace(/ (sarl|sas|eurl|ancien compte)$/, "");
  let branch: string | null = null;
  said = said.replace(/(?: (sud|nord|gare|centre|bis|ii))? (\d+)$/, (_, word: string | undefined, n: string) => {
    branch = word ? `${word} ${n}` : n;
    return "";
  });
  // « Pausa Café Nanterre »: the town is not part of the name.
  const ville = norm(client.ville ?? "");
  for (const town of [ville, ville.replace(/ \d+(e|er)$/, "")])
    if (town !== "" && said.endsWith(` ${town}`)) {
      said = said.slice(0, -town.length - 1);
      break;
    }
  const name = said.split(" ").map(usual).filter((w) => w !== "" && !LINKS.has(w) && !OPTIONAL.has(w));
  return name.length > 0 ? { client, name, branch } : null;
}

/** « … (ancien compte) »: an old file of the same shop, at the same address. */
const sameDoor = (a: Shop, b: Shop): boolean =>
  a.branch === b.branch && a.client.adresse !== null && a.client.adresse === b.client.adresse && a.client.ville === b.client.ville;

function directory(): Directory {
  return shared("shops", () => {
    const byName = new Map<string, Shop[]>();
    const byFirst = new Map<string, string[][]>();
    for (const client of getClients()) {
      const shop = readShop(client);
      if (!shop) continue;
      const key = shop.name.join(" ");
      const others = byName.get(key);
      if (!others) {
        byName.set(key, [shop]);
        byFirst.set(shop.name[0], [...(byFirst.get(shop.name[0]) ?? []), shop.name]);
        continue;
      }
      // Two files with the same company number are one client: keep the file that has the machines.
      const twin = others.findIndex((o) => o.client.memeSiret.includes(client.id) || sameDoor(o, shop));
      if (twin === -1) others.push(shop);
      else if (getMachinesOfClient(client.id).length > getMachinesOfClient(others[twin].client.id).length) others[twin] = shop;
    }
    return { byName, byFirst };
  });
}

/** True when at least one word of this client's name is in the call. */
export function isNamed(client: Client, tokens: Token[]): boolean {
  const shop = readShop(client);
  return shop !== null && shop.name.some((word) => tokens.some((t) => distance(t.word, word) !== null));
}

/** Shops whose own name is this one, whatever their trade: « Pâtisserie Picard » for « Garage Picard ». */
export function shopsCalled(name: string[]): Shop[] {
  const own = ownWords(name).join(" ");
  if (own === "" || COMMON_NAMES.has(own) || TRADES.has(own)) return [];
  const found: Shop[] = [];
  for (const shops of directory().byName.values()) if (ownWords(shops[0].name).join(" ") === own) found.push(...shops);
  return found;
}

/** A name without its trade: ["picard"] for « Boulangerie Picard ». */
export function ownWords(name: string[]): string[] {
  const i = name.findIndex((w) => !TRADES.has(w));
  return i === -1 ? name.slice(-1) : name.slice(i);
}

/** « la Boulangerie Dupont » -> ["boulangerie", "dupont"]. */
export function nameWords(name: string): string[] {
  return norm(name).split(" ").map(usual).filter((w) => w !== "" && !LINKS.has(w) && !OPTIONAL.has(w));
}

// ---------- names heard in a call ----------

export interface Heard {
  shops: Shop[];
  /** Words of the name, as our files write it. */
  name: string[];
  /** Words of the call that make the name. */
  from: number;
  to: number;
  /** Branch said: « Crêpes et Co Sud 50 ». */
  branch: string | null;
  /** Place said right after the name. Two when they differ: « Pausa Café Puteaux, à Villejuif ». */
  places: Place[];
  /** Wrong letters in the name, 0 when it was said exactly. */
  wrong: number;
  /** One of its own words, not only its trade, was said exactly. */
  ownWordExact: boolean;
  /** False when the name may be longer than what we know, or may not be a shop at all. */
  clear: boolean;
  /** The text ends on this name: while the caller talks, the rest may still come. */
  atEnd: boolean;
}

/** « c'est », « ici », « de chez »: a name comes next. */
const CUES = new Set(
  (
    "est ici suis sommes allo bonjour bonsoir salut rebonjour oui brevane chez appelle appelons depuis nom part pour " +
    "patron patronne gerant gerante directeur directrice responsable chef cuisinier cuisiniere serveur serveuse employe employee " +
    "client cliente monsieur madame equipe accueil reception restaurant resto snack commerce magasin etablissement enseigne societe " +
    "entreprise boutique boite " +
    "pardon enfin plutot"
  ).split(" "),
);
/** « le Grand Hôtel Opale » is not « Hôtel Opale ». */
const PART_OF_A_NAME = new Set("grand grande petit petite nouveau nouvelle vieux vieille ancien ancienne ex faux autre".split(" "));
/** A new sentence starts: the name is over. */
const NEXT_SENTENCE = new Set(
  (
    "ma mon mes notre nos votre vos on nous je j tu il elle ils elles ca cela y qui que quand vous c ce cet cette ici allo bonjour " +
    "bonsoir merci donc alors mais parce ou voila ecoutez ecoute euh ben bah bon hein enfin pardon attendez oui non si la le les l " +
    "un une est ai a avec depuis pour et"
  ).split(" "),
);
/** The words before are the subject of a machine trouble, not a shop: « la table du coin ne refroidit plus ». */
const VERBS = new Set("ne n est fait fuit marche va vient sont ont etait goutte coule".split(" "));

/** Places of a call where each shop name is said. The longest names win. */
export function shopsHeard(tokens: Token[], text: string): Heard[] {
  const { byName, byFirst } = directory();
  const near = new Map<string, { name: string[][]; wrong: number }[]>();
  const firsts = (word: string) => {
    let hits = near.get(word);
    if (!hits) {
      hits = [];
      if (word !== "" && !LINKS.has(word))
        for (const [first, name] of byFirst) {
          const wrong = distance(word, first);
          if (wrong !== null) hits.push({ name, wrong });
        }
      near.set(word, hits);
    }
    return hits;
  };

  const all: (Heard & { words: number })[] = [];
  for (let i = 0; i < tokens.length; i++) {
    for (const { name: names, wrong } of firsts(tokens[i].word)) {
      for (const name of names) {
        const span = follow(tokens, i, name, wrong);
        if (!span) continue;
        const read = judge(tokens, text, i, span.to, name);
        if (read) all.push({ ...read, name, shops: byName.get(name.join(" "))!, wrong: span.wrong, ownWordExact: span.ownWordExact, words: name.length });
      }
    }
  }
  all.sort((a, b) => b.words - a.words || a.wrong - b.wrong || a.from - b.from);
  const kept: Heard[] = [];
  for (const h of all) {
    const over = kept.find((k) => h.from <= k.to && h.to >= k.from);
    if (!over) kept.push(h);
    // « Hôtel du Parc » and « Hôtels du Parc » sound the same: both may be meant.
    else if (over.from === h.from && over.to === h.to && over.wrong === h.wrong) over.shops = [...over.shops, ...h.shops];
  }
  kept.sort((a, b) => a.from - b.from);
  return withoutCorrections(tokens, kept);
}

/** Reads a whole name from its first word. Small words between two words are skipped. */
function follow(tokens: Token[], from: number, name: string[], firstWrong: number) {
  const own = new Set(name.filter((w) => !TRADES.has(w)));
  let wrong = firstWrong;
  let ownWordExact = own.has(name[0]) && firstWrong === 0;
  let i = from;
  for (const word of name.slice(1)) {
    let d: number | null = null;
    for (let skipped = 0; d === null; skipped++) {
      i++;
      if (i >= tokens.length || tokens[i].stop || skipped > 3) return null;
      d = distance(tokens[i].word, word);
      if (d === null && !LINKS.has(tokens[i].word)) return null;
    }
    wrong += d;
    if (d === 0 && own.has(word)) ownWordExact = true;
  }
  return { to: i, wrong, ownWordExact };
}

/** Is it really a shop, and is it the whole name? `null` when it is not a shop. */
function judge(tokens: Token[], text: string, from: number, to: number, name: string[]) {
  const alone = name.length === 1;
  if (alone && TRADES.has(name[0])) return null;

  // ----- before the name -----
  let i = from - 1;
  let link = "";
  while (i >= 0 && !tokens[i + 1].stop && LINKS.has(tokens[i].word)) link = tokens[i--].word;
  const start = i < 0 || tokens[i + 1].stop;
  const previous = start ? "" : tokens[i].word;
  const before = tokens.slice(Math.max(0, i - 3), i + 1).map((t) => t.word);
  // « ce n'est pas la Boulangerie… », « à côté du Wok Express »: this shop is not the caller's.
  if (!start && before.slice(-2).includes("pas")) return null;
  if (/^(cote|face|pres|derriere|comme|entre|voisine?s?|concurrente?s?)$/.test(previous) && link !== "") return null;
  if (previous === "chez" && before.join(" ").endsWith("ai travaille chez")) return null;
  const cue = CUES.has(previous);
  // A word glued to the name may belong to it: « Pizzeria Crêpes et Co », « le Port Royal ».
  const glued = !start && link === "" && !cue && !NEXT_SENTENCE.has(previous) && !VERBS.has(previous);
  const longer = glued || PART_OF_A_NAME.has(previous) || (TRADES.has(previous) && !cue && !TRADES.has(name[0]));

  // ----- after the name -----
  let j = to + 1;
  let branch: string | null = null;
  const at = (k: number) => (tokens[k] && !tokens[k].stop ? tokens[k].word : "");
  if (BRANCH.test(at(j)) && /^\d{1,2}$/.test(at(j + 1))) {
    branch = `${at(j)} ${at(j + 1)}`;
    j += 2;
  } else if (/^\d{1,2}$/.test(at(j))) branch = at(j++);
  const place = placeAfter(tokens, text, j);
  const next = tokens[j];
  const word = at(j);
  const atEnd = !next || (tokens.length - j <= 2 && !next.stop && LINKS.has(word)) || (word === "a" && j === tokens.length - 1);
  // « Boulangerie Vasseur et Fils » is longer than « Boulangerie Vasseur ».
  const andMore = word === "et" && at(j + 1) !== "" && !NEXT_SENTENCE.has(at(j + 1));
  const ends = !next || next.stop || place !== null || (NEXT_SENTENCE.has(word) && !andMore) || STREETS.has(word) || machineWordAt(tokens.slice(j, j + 4).map((t) => t.word), 0);
  const verb = VERBS.has(word);

  if (verb && !cue && !place) return null;
  // A single common word, « le Canal », « le Port », needs to be introduced.
  if (alone && !(cue || (start && ends))) return null;
  const introduced = cue || (start && ends) || place !== null;
  // « à Nanterre et à Puteaux »
  const also = place && ["et", "ou", "puis"].includes(tokens[place.to + 1]?.word ?? "") ? 2 : 1;
  const second = place ? placeAfter(tokens, text, place.to + also, true) : null;
  return { from, to, branch, places: [place, second].filter((p) => p !== null), clear: introduced && ends && !longer, atEnd };
}

/** « Burger Station, enfin non pardon, Tacos City »: the last one counts. */
function withoutCorrections(tokens: Token[], heard: Heard[]): Heard[] {
  let first = 0;
  for (let k = 1; k < heard.length; k++) {
    const between = tokens.slice(heard[k - 1].to + 1, heard[k].from).map((t) => t.word);
    if (between.some((w) => ["pardon", "non", "plutot", "rectification", "excusez", "erreur"].includes(w))) first = k;
  }
  return heard.slice(first);
}

/** Street words said after a name: « rue de Rivoli » -> ["rivoli"]. */
export function streetSaid(tokens: Token[], from: number): string[] {
  const i = tokens.findIndex((t, k) => k >= from && k < from + 8 && STREETS.has(t.word));
  if (i === -1) return [];
  const words: string[] = [];
  for (let k = i + 1; k < tokens.length && words.length < 3; k++) {
    if (tokens[k].stop || NEXT_SENTENCE.has(tokens[k].word)) if (!LINKS.has(tokens[k].word)) break;
    if (!LINKS.has(tokens[k].word)) words.push(tokens[k].word);
  }
  return words;
}
