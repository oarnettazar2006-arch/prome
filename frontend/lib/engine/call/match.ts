// From what was heard to a known client and a known machine. Same code for every engine.
// A doubt gives `null` and one question to ask. Never a choice at random.
import { findClients, getMachinesOfClient, norm } from "../../data/index.ts";
import type { Client, ClientCandidat, Machine } from "../../data/index.ts";
import {
  COLD_NEGATIVE,
  COLD_POSITIVE,
  editDistance,
  isFiller,
  isInTown,
  isTrade,
  nameKind,
  opensLikeShop,
  plain,
  townSaid,
} from "./vocabulary.ts";

export interface Match<T> {
  found: T | null;
  question: string | null;
  /** The question offers known answers (« Glacéo ou Kalda ? »): it is worth asking during the call. */
  isChoice: boolean;
  /** How many files were close to what was said. */
  near: number;
}

/** Below this score, the name is not the one that was said. */
const SURE = 0.85;
/** The town was said, and only one close name is there: « Crêpe & Co à Nanterre ». */
const SURE_IN_TOWN = 0.8;
/** Two clients closer than this are too alike to choose. */
const GAP = 0.05;
const CLOSE = 0.7;

function list(items: string[]): string {
  return items.length < 2 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} ou ${items[items.length - 1]}`;
}
const distinct = (values: (string | null)[]): string[] => [...new Set(values.filter((v): v is string => v !== null))];

// ---------- client ----------

const label = (c: Client): string => (c.ville ? `${c.nom} à ${c.ville}` : c.nom);

/** Two files with the same company number are one client: keep the file that has the machines. */
function mergeDuplicates(candidates: ClientCandidat[]): ClientCandidat[] {
  const kept: ClientCandidat[] = [];
  for (const c of candidates) {
    const i = kept.findIndex((k) => k.client.memeSiret.includes(c.client.id));
    if (i === -1) kept.push(c);
    else if (getMachinesOfClient(c.client.id).length > getMachinesOfClient(kept[i].client.id).length)
      kept[i] = { client: c.client, score: kept[i].score };
  }
  return kept;
}

// The client files do not change while the app runs, and a call in progress repeats the same name every few seconds.
const searched = new Map<string, ClientCandidat[]>();
function search(name: string): ClientCandidat[] {
  let found = searched.get(name);
  if (!found) {
    found = mergeDuplicates(findClients(name, undefined, 10_000).filter((c) => c.score >= CLOSE));
    if (searched.size > 1_000) searched.clear();
    searched.set(name, found);
  }
  return found;
}

/** « Sud 19 », « Bis », « Gare 86 »: the words that tell one shop from its namesakes. */
const looksLikeBranch = (word: string): boolean =>
  /\d/.test(word) || ["sud", "nord", "gare", "centre", "bis", "ii"].some((b) => editDistance(word, b) <= (b.length > 3 ? 2 : 1));

interface Reading {
  words: string;
  /** Words left out at the end could name another shop: the client is proposed, not chosen. */
  unsure: boolean;
}

/** « & Co », as a transcription writes it: « et compagnie », « and Co », « éco ». */
const AND_CO = /(?: (?:et|and|en|n))? (?:co|compagnie|company|cie|ko|caux|cau|eco|echo)\b/;

/** A name as it was said, then without its article, its trade word, or the words that follow it. */
function readings(name: string): Reading[] {
  const words = norm(name).split(" ");
  const out: Reading[] = [{ words: words.join(" "), unsure: false }];
  if (AND_CO.test(out[0].words)) out.push({ words: out[0].words.replace(AND_CO, " et co"), unsure: false });
  if (["le", "la", "les", "l"].includes(words[0])) out.push({ words: words.slice(1).join(" "), unsure: false });
  const trade = words.findIndex(isTrade);
  if (trade !== -1 && trade < 2) out.push({ words: words.slice(trade + 1).join(" "), unsure: false });
  for (let n = words.length - 1; n >= Math.max(2, words.length - 4); n--)
    out.push({ words: words.slice(0, n).join(" "), unsure: words.slice(n).some(looksLikeBranch) });
  return out.filter((r) => nameKind(r.words) === "proper");
}

function bestReading(name: string): { candidates: ClientCandidat[]; reading: Reading } {
  const asItIs: Reading = { words: norm(name), unsure: false };
  // « Café du Commerce », only common words, must exist exactly.
  if (nameKind(name) === "trade")
    return { candidates: search(asItIs.words).filter((c) => norm(c.client.nom) === asItIs.words), reading: asItIs };
  let best = { candidates: [] as ClientCandidat[], reading: asItIs };
  for (const reading of readings(name)) {
    const candidates = search(reading.words);
    if ((candidates[0]?.score ?? 0) > (best.candidates[0]?.score ?? 0)) best = { candidates, reading };
    if (best.candidates[0]?.score === 1) break;
  }
  return best;
}

const withoutArticles = (name: string): string =>
  norm(name)
    .split(" ")
    .filter((w) => !isFiller(w))
    .join(" ");

type NameMatch = Match<Client> & { score: number };

function matchName(name: string, town: string | null): NameMatch {
  const { candidates, reading } = bestReading(name);
  const here = town ? candidates.filter((c) => isInTown(c.client.ville, town)) : [];
  const pool = here.length > 0 ? here : candidates;
  const best = pool[0];
  const doubt = (question: string, isChoice = false): NameMatch => ({
    found: null,
    question,
    isChoice,
    near: pool.length,
    score: best?.score ?? 0,
  });

  if (!best) return doubt(`Je ne trouve pas « ${name} » dans nos clients. Pouvez-vous épeler le nom ?`);
  const sure = here.length === 1 ? SURE_IN_TOWN : SURE;
  if (best.score < sure || reading.unsure) return doubt(`Avez-vous bien dit ${label(best.client)} ?`);

  const alike = pool.filter((c) => c.score > best.score - GAP);
  // « Sud 37 » and « Sud 77 » are close, but only one is the name that was said, word for word.
  const exact = alike.filter((c) => withoutArticles(c.client.nom) === withoutArticles(reading.words));
  const chosen = exact.length === 1 ? exact : alike;
  if (chosen.length > 1) {
    const labels = distinct(chosen.map((c) => label(c.client)));
    const readable = labels.length <= 3 && new Set(labels.map(norm)).size === labels.length;
    return readable
      ? doubt(`Quel établissement : ${list(labels)} ?`, true)
      : doubt(`Plusieurs clients s'appellent « ${name} ». Quelle est votre adresse ?`, true);
  }
  const client = chosen[0].client;
  if (town && !isInTown(client.ville, town)) return doubt(`Notre fichier indique ${label(client)}. Est-ce bien vous ?`, true);
  return { found: client, question: null, isChoice: false, near: pool.length, score: best.score };
}

const NO_NAME: NameMatch = {
  found: null,
  question: "Quel est le nom de votre établissement ?",
  isChoice: false,
  near: 0,
  score: 0,
};

export function matchClient(names: string[], text: string): Match<Client> {
  const results = names
    .filter((n) => nameKind(n) !== "none")
    .map((name) => {
      // « Café de Paris »: the town inside the name is not the town of the caller.
      const result = matchName(name, townSaid(plain(text).replace(` ${norm(name)} `, " ; ")));
      // Any two words can look like a name: an unknown one is repeated to the caller only if it opens like a shop.
      return !result.found && result.score < SURE && !opensLikeShop(name) ? NO_NAME : result;
    });
  if (results.length === 0) return NO_NAME;
  // The names come best first. A second, different client is a doubt only if it was as clear as the first.
  const best = results.reduce((a, b) => (b.score > a.score + GAP ? b : a));
  const rivals = results.filter((r) => r.found && r.score > best.score - GAP && r.found.id !== best.found?.id);
  if (!best.found || rivals.length === 0) return best;
  const labels = distinct([best, ...rivals].map((r) => label(r.found!)));
  return { found: null, question: `Quel établissement : ${list(labels)} ?`, isChoice: true, near: labels.length };
}

// ---------- machine ----------

const SPOKEN: Record<string, string> = {
  "Armoire réfrigérée": "armoire réfrigérée",
  "Cellule de refroidissement": "cellule de refroidissement",
  [COLD_NEGATIVE]: "chambre froide négative",
  [COLD_POSITIVE]: "chambre froide positive",
  "Four mixte": "four mixte",
  "Fourneau / plaque": "plaque de cuisson",
  "Groupe de condensation": "groupe froid",
  "Hotte d'extraction": "hotte",
  "Lave-vaisselle à capot": "lave-vaisselle",
  "Machine à glaçons": "machine à glaçons",
  "Saladette / table réfrigérée": "table réfrigérée",
  "Vitrine réfrigérée": "vitrine réfrigérée",
};
const spoken = (type: string | null): string => (type ? (SPOKEN[type] ?? type.toLowerCase()) : "machine");
const masculine = (type: string | null): boolean =>
  ["Four mixte", "Groupe de condensation", "Lave-vaisselle à capot"].includes(type ?? "");

/** The one question that separates machines which all fit what was said. */
function whichOne(machines: Machine[]): string {
  const types = distinct(machines.map((m) => m.type));
  if (types.length > 1) {
    if (types.length === 2 && types.includes(COLD_NEGATIVE) && types.includes(COLD_POSITIVE))
      return "Quelle chambre froide : la positive ou la négative ?";
    return types.length > 4 ? "Quelle machine est en panne ?" : `Quelle machine : ${list(types.map(spoken))} ?`;
  }
  const which = `${masculine(types[0] ?? null) ? "Quel" : "Quelle"} ${spoken(types[0] ?? null)}`;
  const brands = distinct(machines.map((m) => m.marque));
  if (brands.length > 1) return `${which} : ${list(brands)} ?`;
  const places = distinct(machines.map((m) => m.localisation));
  if (places.length > 1) return `${which} ? Dans nos fiches : ${list(places)}.`;
  return `${which} ? Lisez le modèle sur la plaque : ${list(distinct(machines.map((m) => m.modele)))}.`;
}

export function matchMachine(client: Client, types: string[], brands: string[], text: string): Match<Machine> {
  const all = getMachinesOfClient(client.id);
  const doubt = (question: string, near: number, isChoice: boolean): Match<Machine> => ({ found: null, question, isChoice, near });
  if (types.length === 0 && brands.length === 0) return doubt("Quelle machine est en panne ?", 0, false);

  const ofType = types.length > 0 ? all.filter((m) => m.type !== null && types.includes(m.type)) : all;
  if (ofType.length === 0)
    return doubt(`Aucune machine de ce type dans la fiche de ce client (${types.map(spoken).join(", ")}). De quelle machine s'agit-il ?`, 0, true);
  const ofBrand = brands.length > 0 ? ofType.filter((m) => m.marque !== null && brands.includes(m.marque)) : ofType;
  if (ofBrand.length === 0) {
    const known = list(distinct(ofType.map((m) => m.marque)));
    return doubt(`Notre fiche indique ${known}, pas ${brands.join(" ni ")}. Quelle marque lisez-vous sur la machine ?`, ofType.length, true);
  }
  // « Celle de la cave »: the place, when it was said, can settle it.
  const said = plain(text);
  const byPlace = ofBrand.filter((m) => m.localisation && said.includes(` ${norm(m.localisation.replace(/\(.*\)/, ""))} `));
  const left = ofBrand.length > 1 && byPlace.length > 0 ? byPlace : ofBrand;
  if (left.length === 1) return { found: left[0], question: null, isChoice: false, near: ofBrand.length };
  return doubt(whichOne(left), left.length, true);
}
