// From what was heard to a known client and a known machine. Same code for both engines.
// A doubt gives `null` and one question to ask. Never a choice at random.
import { findClients, getMachinesOfClient, norm } from "../../data/index.ts";
import type { Client, ClientCandidat, Machine } from "../../data/index.ts";
import { COLD_NEGATIVE, COLD_POSITIVE, isInTown, isTrade, nameKind, opensLikeShop, plain, townSaid } from "./vocabulary.ts";

export interface Match<T> {
  found: T | null;
  question: string | null;
}

/** Below this score, the name is not the one that was said. */
const SURE = 0.85;
/** Two clients closer than this are too alike to choose. */
const GAP = 0.05;
const CLOSE = 0.7;

// ---------- client ----------

const label = (c: Client): string => (c.ville ? `${c.nom} à ${c.ville}` : c.nom);

function list(items: string[]): string {
  return items.length < 2 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} ou ${items[items.length - 1]}`;
}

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

/** Shorter readings of a name: without its article, its trade word, or the words added at the end. */
function readings(name: string): string[] {
  const words = norm(name).split(" ");
  const out = [words.join(" ")];
  if (["le", "la", "les", "l"].includes(words[0])) out.push(words.slice(1).join(" "));
  const trade = words.findIndex(isTrade);
  if (trade !== -1 && trade < 2) out.push(words.slice(trade + 1).join(" "));
  for (let n = words.length - 1; n >= Math.max(2, words.length - 4); n--) out.push(words.slice(0, n).join(" "));
  return [...new Set(out)].filter((r) => nameKind(r) === "proper");
}

/** Candidates for the reading that fits best. « Café du Commerce », only trade words, must exist as it is. */
function candidates(name: string): ClientCandidat[] {
  if (nameKind(name) === "trade")
    return mergeDuplicates(findClients(name, undefined, 60)).filter((c) => norm(c.client.nom) === norm(name));
  let best: ClientCandidat[] = [];
  for (const reading of readings(name)) {
    const found = findClients(reading, undefined, 60);
    if ((found[0]?.score ?? 0) > (best[0]?.score ?? 0)) best = found;
    if (best[0]?.score === 1) break;
  }
  return mergeDuplicates(best);
}

function matchName(name: string, town: string | null): Match<Client> & { score: number } {
  const near = candidates(name);
  const here = town ? near.filter((c) => isInTown(c.client.ville, town)) : near;
  const pool = here.length > 0 && here[0].score >= CLOSE ? here : near;
  const best = pool[0];
  const score = best?.score ?? 0;

  if (!best || score < CLOSE)
    return { found: null, score, question: `Je ne trouve pas « ${name} » dans nos clients. Pouvez-vous épeler le nom ?` };
  if (score < SURE) return { found: null, score, question: `Avez-vous bien dit ${label(best.client)} ?` };

  const alike = pool.filter((c) => c.score > score - GAP);
  if (alike.length > 3)
    return { found: null, score, question: `Plusieurs clients s'appellent « ${name} ». Quelle est votre adresse ?` };
  if (alike.length > 1)
    return { found: null, score, question: `Quel établissement : ${list(alike.map((c) => label(c.client)))} ?` };
  if (town && !isInTown(best.client.ville, town))
    return { found: null, score, question: `Notre fichier indique ${label(best.client)}. Est-ce bien vous ?` };
  return { found: best.client, question: null, score };
}

const ASK_NAME = "Quel est le nom de votre établissement ?";

export function matchClient(names: string[], text: string): Match<Client> {
  const real = names.filter((n) => nameKind(n) !== "none");
  if (real.length === 0) return { found: null, question: ASK_NAME };
  const results = real.map((name) => {
    // « Café de Paris »: the town inside the name is not the town of the caller.
    const around = plain(text).replace(` ${norm(name)} `, " ; ");
    const result = matchName(name, townSaid(around));
    // Any two words can look like a name: an unknown one is repeated to the caller only if it opens like a shop.
    return result.score < SURE && !opensLikeShop(name) ? { ...result, found: null, question: ASK_NAME, score: 0 } : result;
  });
  // The names come best first. A second, different client is a doubt only if it was as clear as the first.
  const best = results.reduce((a, b) => (b.score > a.score + GAP ? b : a));
  const rivals = results.filter((r) => r.found && r.score > best.score - GAP && r.found.id !== best.found?.id);
  if (best.found && rivals.length > 0)
    return { found: null, question: `Quel établissement : ${list([best, ...rivals].map((r) => label(r.found!)))} ?` };
  return { found: best.found, question: best.question };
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
const masculine = (type: string | null): boolean => ["Four mixte", "Groupe de condensation", "Lave-vaisselle à capot"].includes(type ?? "");
const distinct = (values: (string | null)[]): string[] => [...new Set(values.filter((v): v is string => v !== null))];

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
  if (types.length === 0 && brands.length === 0) return { found: null, question: "Quelle machine est en panne ?" };

  const ofType = types.length > 0 ? all.filter((m) => m.type !== null && types.includes(m.type)) : all;
  if (ofType.length === 0)
    return {
      found: null,
      question: `Aucune machine de ce type dans la fiche de ce client (${types.map(spoken).join(", ")}). De quelle machine s'agit-il ?`,
    };
  const ofBrand = brands.length > 0 ? ofType.filter((m) => m.marque !== null && brands.includes(m.marque)) : ofType;
  if (ofBrand.length === 0) {
    const known = distinct(ofType.map((m) => m.marque));
    return { found: null, question: `Notre fiche indique ${list(known)}, pas ${brands.join(" ni ")}. Quelle marque lisez-vous sur la machine ?` };
  }
  if (ofBrand.length === 1) return { found: ofBrand[0], question: null };

  // « Celle de la cave »: the place, when it was said, can settle it.
  const said = plain(text);
  const byPlace = ofBrand.filter((m) => m.localisation && said.includes(` ${norm(m.localisation.replace(/\(.*\)/, ""))} `));
  if (byPlace.length === 1) return { found: byPlace[0], question: null };
  return { found: null, question: whichOne(byPlace.length > 1 ? byPlace : ofBrand) };
}
