// From what was heard to a known client and a known machine. Same code for every engine.
// A doubt gives `null` and one question to ask. Never a choice at random: a wrong client costs more than a question.
import { getMachinesOfClient, norm } from "../../data/index.ts";
import type { Client, Machine } from "../../data/index.ts";
import { listen, type Token } from "./listen.ts";
import { nameWords, shopsCalled, shopsHeard, streetSaid, type Heard, type Shop } from "./shops.ts";
import { isInTown, placesSaid, type Place } from "./towns.ts";
import { COLD_NEGATIVE, COLD_POSITIVE, nameKind, opensLikeShop, plain } from "./vocabulary.ts";

export interface Match<T> {
  found: T | null;
  question: string | null;
  /** The question offers known answers (« Glacéo ou Kalda ? »): it is worth asking during the call. */
  isChoice: boolean;
  /** How many files were close to what was said. */
  near: number;
}

function list(items: string[]): string {
  return items.length < 2 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} ou ${items[items.length - 1]}`;
}
const distinct = (values: (string | null)[]): string[] => [...new Set(values.filter((v): v is string => v !== null))];

// ---------- client ----------

const NO_NAME: Match<Client> = { found: null, question: "Quel est le nom de votre établissement ?", isChoice: false, near: 0 };
/** Wrong letters accepted in a name, and only when the town leaves one shop. */
const MAX_WRONG = 2;

const label = (c: Client): string => (c.ville ? `${c.nom} à ${c.ville}` : c.nom);
/** Two shops of one name in one town: the address tells them apart. */
const withAddress = (c: Client): string => (c.adresse ? `${c.nom}, ${c.adresse}` : label(c));

/** What a reader heard: the rules, the local model or the online one. */
interface Reader {
  names: string[];
  types: string[];
  brands: string[];
}

interface Call {
  text: string;
  tokens: Token[];
  /** Places said away from any shop name: « je vous appelle de Nanterre ». */
  elsewhere: Place[];
  live: boolean;
  /** This client has a machine of the type and of the brand that were said. */
  owns: (client: Client) => boolean;
}

/**
 * The client who calls. `names` are the names a reader picked: they only serve to repeat an unknown name.
 * The client itself always comes from the words of the call, so a model cannot choose one.
 */
export function matchClient({ names, types, brands }: Reader, text: string, live = false): Match<Client> {
  const tokens = listen(text);
  const heard = shopsHeard(tokens, text);
  const elsewhere = placesSaid(tokens, text).filter((p) => !heard.some((h) => p.from <= h.to && p.to >= h.from));
  const owns = (client: Client) =>
    types.length === 1 && brands.length === 1 && getMachinesOfClient(client.id).some((m) => m.type === types[0] && m.marque === brands[0]);
  const call: Call = { text, tokens, elsewhere, live, owns };
  if (heard.length === 0) return unknownName(names, call);

  const clear = heard.some((h) => h.clear) ? heard.filter((h) => h.clear) : heard;
  // The same name said twice is one shop: keep the time when the place was said.
  const byName = new Map<string, Heard>();
  for (const h of clear) if (!byName.has(h.name.join(" ")) || h.places.length > 0) byName.set(h.name.join(" "), h);
  const answers = [...byName.values()].map((h) => ({ heard: h, match: decide(h, call) }));
  if (answers.length === 1) return answers[0].match;
  const choices = answers.map(({ heard: h, match }) => (match.found ? label(match.found) : said(h, call)));
  return doubt(`Quel établissement : ${list(distinct(choices))} ?`, answers.length, true);
}

const doubt = (question: string | null, near: number, isChoice: boolean): Match<Client> => ({ found: null, question, isChoice, near });
const said = (h: Heard, { text, tokens }: Call): string => text.slice(tokens[h.from].at, tokens[h.to].end);

function decide(h: Heard, call: Call): Match<Client> {
  const near = h.shops.length;
  const name = said(h, call);
  // « c'est la Maison Garnier… »: while the caller talks, the town may be the next word.
  if (call.live && h.atEnd && h.places.length === 0) return doubt(null, near, false);

  let shops = h.shops;
  if (h.branch) {
    const branch = h.branch;
    shops = shops.filter((s) => s.branch === branch || s.branch?.endsWith(` ${branch}`));
  }
  const places = h.places.length > 0 ? h.places : call.elsewhere;
  const towns = distinct(places.map((p) => p.town ?? `? ${p.said}`));
  if (towns.length > 1) return doubt(`Dans quelle ville est votre établissement « ${name} » ?`, near, true);

  const place = places[0];
  if (place) {
    const { town } = place;
    const here = town ? shops.filter((s) => isInTown(s.client.ville, town)) : [];
    if (here.length === 0) return notThere(h.name, name, place, near);
    shops = here;
    const street = streetSaid(call.tokens, h.to);
    const onStreet = (s: Shop) => street.some((w) => ` ${norm(s.client.adresse ?? "")} `.includes(` ${w} `));
    if (street.length > 0 && shops.some(onStreet)) shops = shops.filter(onStreet);
    else if (street.length > 0 && shops.length === 1)
      return doubt(`Notre fichier indique ${withAddress(shops[0].client)}. Est-ce bien vous ?`, near, true);
    const owners = shops.filter((s) => call.owns(s.client));
    if (owners.length === 1) shops = owners;
    if (shops.length > 1) {
      const addresses = distinct(shops.map((s) => withAddress(s.client)));
      return addresses.length <= 3
        ? doubt(`Quel établissement : ${list(addresses)} ?`, near, true)
        : doubt(`Plusieurs clients s'appellent « ${name} » ${where(place)}. Quelle est votre adresse ?`, near, true);
    }
  } else if (shops.length > 1) {
    // No town, and several shops of that name: the machine may tell, when its type and its brand were said.
    const owners = shops.filter((s) => call.owns(s.client));
    if (owners.length !== 1) {
      return shops.length <= 3
        ? doubt(`Quel établissement : ${list(distinct(shops.map((s) => label(s.client))))} ?`, near, true)
        : doubt(`Plusieurs clients s'appellent « ${name} ». Dans quelle ville êtes-vous ?`, near, true);
    }
    shops = owners;
  }

  if (shops.length !== 1) return doubt(`Plusieurs clients s'appellent « ${name} ». Quelle est votre adresse ?`, near, true);
  const { client } = shops[0];
  const exact = h.wrong === 0 || (place !== undefined && h.ownWordExact && h.wrong <= MAX_WRONG);
  // « le Théâtre », « le Canal »: one common word is not enough without a town.
  const named = place !== undefined || h.branch !== null || h.name.length > 1;
  if (!h.clear || !exact || !named) return doubt(`Avez-vous bien dit ${label(client)} ?`, near, true);
  return { found: client, question: null, isChoice: false, near };
}

/** The name is known, but not in that town. */
function notThere(words: string[], name: string, place: Place, near: number): Match<Client> {
  const { town } = place;
  const sameOwner = town ? shopsCalled(words).filter((s) => isInTown(s.client.ville, town)) : [];
  if (sameOwner.length === 1) return doubt(`Notre fichier indique ${label(sameOwner[0].client)}. Est-ce bien vous ?`, near, true);
  return doubt(`Nous n'avons pas de « ${name} » ${where(place)}. Quelle est votre adresse ?`, near, true);
}

const where = ({ said: name }: Place): string =>
  name.startsWith("dans ") ? name : `à ${name}`.replace(/^à le /i, "au ").replace(/^à les /i, "aux ");

/** No name of our files was said. An unknown name is repeated to the caller only if it looks like a shop. */
function unknownName(names: string[], { elsewhere, text }: Call): Match<Client> {
  const real = names.filter((n) => nameKind(n) !== "none");
  const town = elsewhere.length === 1 ? elsewhere[0].town : null;
  for (const name of town ? real : []) {
    const close = shopsCalled(nameWords(name)).filter((s) => isInTown(s.client.ville, town!));
    if (close.length === 1) return doubt(`Notre fichier indique ${label(close[0].client)}. Est-ce bien vous ?`, 1, true);
  }
  // « C'est Burger King »: introduced, and written with a capital letter.
  const introduced = (n: string) => /^\p{Lu}/u.test(n) && /(?:c['’]est|ici|chez)\s+(?:le |la |les |l['’])?$/iu.test(text.slice(0, text.indexOf(n)));
  const shop = real.find(opensLikeShop) ?? real.find(introduced);
  if (!shop) return NO_NAME;
  return doubt(`Je ne trouve pas « ${shop} » dans nos clients. Quel est le nom exact de votre établissement ?`, 0, false);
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
  const unsure = (question: string, near: number, isChoice: boolean): Match<Machine> => ({ found: null, question, isChoice, near });
  if (types.length === 0 && brands.length === 0) return unsure("Quelle machine est en panne ?", 0, false);

  const ofType = types.length > 0 ? all.filter((m) => m.type !== null && types.includes(m.type)) : all;
  if (ofType.length === 0)
    return unsure(`Aucune machine de ce type dans la fiche de ce client (${types.map(spoken).join(", ")}). De quelle machine s'agit-il ?`, 0, true);
  const ofBrand = brands.length > 0 ? ofType.filter((m) => m.marque !== null && brands.includes(m.marque)) : ofType;
  if (ofBrand.length === 0) {
    const known = list(distinct(ofType.map((m) => m.marque)));
    return unsure(`Notre fiche indique ${known}, pas ${brands.join(" ni ")}. Quelle marque lisez-vous sur la machine ?`, ofType.length, true);
  }
  // « Celle de la cave »: the place, when it was said, can settle it.
  const words = plain(text);
  const byPlace = ofBrand.filter((m) => m.localisation && words.includes(` ${norm(m.localisation.replace(/\(.*\)/, ""))} `));
  const left = ofBrand.length > 1 && byPlace.length > 0 ? byPlace : ofBrand;
  if (left.length === 1) return { found: left[0], question: null, isChoice: false, near: ofBrand.length };
  return unsure(whichOne(left), left.length, true);
}
