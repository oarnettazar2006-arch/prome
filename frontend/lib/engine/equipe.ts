// The day of the Paris team, and the questions of the planner about it: who is where, until when, who is free.
// Everything comes from the planning. Simple rules, no model: the question is data, it is never run nor repeated.
// - Two people with the same first name, or a name we do not know: Prome asks, it never picks one.
// - Every answer says it is the planned time: Prome does not know yet whether somebody is late.
// - No score, no ranking. A person who is absent is « absent »: the reason never leaves the engine.
import { getClient, getClients, getMachine, getPlannedVisits, getTechnicians, isWorking, norm } from "../data/index.ts";
import type { PlannedVisit, Technician } from "../data/index.ts";
import { RequestError } from "./errors.ts";

export const CRENEAUX = ["08:00-10:00", "10:00-12:00", "13:30-15:30", "15:30-17:30"];
export const JOUR_PAR_DEFAUT = "2026-12-01";
export const QUESTION_MAX = 300;

export type Metier = "froid" | "cuisine";

export interface VisiteEquipe {
  id: string;
  creneau: string;
  client: string;
  ville: string | null;
  machine: string | null;
  /** "depannage", "revisite" or "preventive". */
  type: string;
  /** The part is not there yet: the visit may move. */
  attendPiece: boolean;
}

export interface MembreEquipe {
  matricule: string;
  prenom: string;
  metier: Metier;
  visites: VisiteEquipe[];
  creneauxLibres: string[];
}

export interface EquipeResponse {
  date: string;
  /** The days the planning covers. */
  dates: string[];
  /** People with a visit first, then by first name. */
  membres: MembreEquipe[];
}

export interface ReponseEquipe {
  date: string;
  /** "question": Prome needs one more word from the planner. */
  genre: "reponse" | "question";
  fr: string;
  en: string;
  /** The visits the answer rests on. */
  preuves: { matricule: string; prenom: string; visite: VisiteEquipe }[];
  /** Who is meant, when several people are possible. */
  choix: { matricule: string; prenom: string; metier: Metier; fr: string; en: string }[];
  /** « Who is free »: the people without a visit on that slot, in alphabetical order. */
  libres: { matricule: string; prenom: string }[];
}

const METIER: Record<string, Metier> = { "Technicien frigoriste": "froid", "Technicien cuisine professionnelle": "cuisine" };
const METIER_EN: Record<Metier, string> = { froid: "refrigeration", cuisine: "kitchen" };

// ---------- the day ----------

const planningDays = () => [...new Set(getPlannedVisits().map((v) => v.date))].sort();

function checkDate(date: unknown): string {
  if (date === undefined || date === null || date === "") return JOUR_PAR_DEFAUT;
  if (typeof date !== "string" || !planningDays().includes(date))
    throw new RequestError("date_invalide", "Le planning va du 1er au 5 décembre 2026.");
  return date;
}

/** The technicians of Paris who go on visits, present or not that day. */
const parisTeam = (date: string): Technician[] =>
  getTechnicians().filter(
    (t) => t.actif && t.site === "Gennevilliers" && t.poste in METIER && (t.dateSortie === null || t.dateSortie > date),
  );

function toVisit(v: PlannedVisit): VisiteEquipe {
  return {
    id: v.id,
    creneau: v.creneau,
    client: v.clientNom,
    ville: getClient(v.clientId)?.ville ?? null,
    machine: (v.machineId && getMachine(v.machineId)?.type) || null,
    type: v.type,
    attendPiece: v.statut === "en_attente_piece",
  };
}

export function equipe(date?: unknown): EquipeResponse {
  const day = checkDate(date);
  const planned = getPlannedVisits(day);
  const membres = parisTeam(day)
    .filter((t) => isWorking(t.matricule, day))
    .map((t): MembreEquipe => {
      const visites = planned
        .filter((v) => v.technicien === t.matricule)
        .map(toVisit)
        .sort((a, b) => a.creneau.localeCompare(b.creneau) || a.id.localeCompare(b.id));
      const creneauxLibres = CRENEAUX.filter((c) => !visites.some((v) => v.creneau === c));
      return { matricule: t.matricule, prenom: t.prenom, metier: METIER[t.poste], visites, creneauxLibres };
    })
    .sort(
      (a, b) =>
        Number(b.visites.length > 0) - Number(a.visites.length > 0) ||
        a.prenom.localeCompare(b.prenom, "fr") ||
        a.matricule.localeCompare(b.matricule),
    );
  return { date: day, dates: planningDays(), membres };
}

// ---------- reading the question ----------

const DAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const DAYS_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const weekday = (date: string) => new Date(date + "T00:00:00Z").getUTCDay();
const dayNumber = (date: string) => Number(date.slice(8));
const dayFr = (date: string) => `${DAYS[weekday(date)]} ${dayNumber(date) === 1 ? "1er" : dayNumber(date)} décembre`;
const dayEn = (date: string) => `${DAYS_EN[weekday(date)]} ${dayNumber(date)} December`;

const HOURS: Record<string, string> = {
  huit: "8", neuf: "9", dix: "10", onze: "11", douze: "12", treize: "13", quatorze: "14", quinze: "15", seize: "16", "dix sept": "17",
};

/** Same words on both sides: « Paris 15e », « Paris 15 » and « Paris 15ème » are one place. */
const words = (s: string) => ` ${norm(s).replace(/\bparis (\d{1,2})(?:er|e|eme)?\b/g, "paris $1")} `;
const has = (text: string, phrase: string) => text.includes(` ${phrase} `);

/** The hour said, in minutes. « 14 h », « 14h30 », « 14:00 », « midi ». */
function hourIn(raw: string): number | null {
  const text = ` ${raw.toLowerCase()} `
    .replace(/(dix[ -]sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize)(?=\s+heures?)/g, (w) => HOURS[w.replace("-", " ")]);
  const m = text.match(/(?<!\d)(\d{1,2})\s*(?:h(?:eures?)?|:)\s*(\d{2})?(?![\d\p{L}])/u);
  if (m && Number(m[1]) < 24 && Number(m[2] ?? 0) < 60) return Number(m[1]) * 60 + Number(m[2] ?? 0);
  return /\bmidi\b/.test(text) && !/apr[eè]s[- ]midi/.test(text) ? 12 * 60 : null;
}

const minutes = (clock: string) => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3));
const start = (slot: string) => slot.slice(0, 5);
const end = (slot: string) => slot.slice(6);

/** The cities named in the question. « Saint-Ouen » is enough for « Saint-Ouen-sur-Seine ». */
function citiesIn(text: string): { cities: Set<string>; said: string } {
  let longest = 0;
  let said = "";
  let cities = new Set<string>();
  for (const name of new Set(getClients().map((c) => c.ville))) {
    if (!name) continue;
    const parts = words(name).trim().split(" ");
    for (let n = parts.length; n > 0; n--) {
      if (n === 1 && parts[0] === "saint") break;
      const phrase = parts.slice(0, n).join(" ");
      if (!has(text, phrase)) continue;
      if (n > longest) {
        longest = n;
        said = phrase;
        cities = new Set();
      }
      if (n === longest) cities.add(name);
      break;
    }
  }
  return { cities, said };
}

/** The visits whose client is named: the longest run of at least two words of the name, one of them a real word. */
function clientsIn(text: string, visits: VisiteEquipe[]): { ids: Set<string>; said: string } {
  let longest = 1;
  let said = "";
  let ids = new Set<string>();
  for (const v of visits) {
    const parts = words(v.client).trim().split(" ");
    let best = "";
    let length = 0;
    for (let i = 0; i < parts.length; i++)
      for (let j = parts.length; j - i > length; j--) {
        const run = parts.slice(i, j);
        if (run.length > 1 && run.some((w) => w.length > 3 && !/^(paris|gare|nord|sud|centre)$/.test(w)) && has(text, run.join(" "))) {
          best = run.join(" ");
          length = run.length;
          break;
        }
      }
    if (length > longest) {
      longest = length;
      said = best;
      ids = new Set();
    }
    if (length === longest && length > 1) ids.add(v.id);
  }
  return { ids, said };
}

const NOT_A_PLACE = /^(?:quel(?:le)?s?|la|le|les|l|un|une|des|mon|son|sa|ses|leurs?|cette|cet|ce|midi|partir|peu|cote|qui|quoi|nouveau|temps|present|aujourd|faire)$/;

/** « à Marseille »: a place we do not know must be said, never skipped in silence. */
function unknownPlace(raw: string, firstNames: Set<string>): boolean {
  for (const [, word] of raw.matchAll(/(?<!\p{L})(?:à|À|chez)\s+([\p{L}][\p{L}'’-]*)/gu)) {
    const [first] = norm(word).split(" ");
    if (first && !NOT_A_PLACE.test(first) && !firstNames.has(first)) return true;
  }
  return false;
}

/** A day other than the one on screen. The answer would be about the wrong day: Prome asks. */
function otherDay(text: string, date: string): boolean {
  if (/ (demain|hier|apres demain|avant hier|semaine prochaine) /.test(text)) return true;
  const named = DAYS.filter((d) => has(text, d));
  if (named.some((d) => d !== DAYS[weekday(date)])) return true;
  const numbered = text.match(/ (\d{1,2})(?:er)? decembre /);
  return numbered !== null && Number(numbered[1]) !== dayNumber(date);
}

// ---------- writing the answer ----------

const LIMIT_FR = "C'est l'heure prévue au planning : Prome ne sait pas encore si la personne a du retard.";
const LIMIT_EN = "This is the planned time: PROME does not know yet whether the person is running late.";

const atFr = (city: string) => (city.startsWith("Le ") ? `au ${city.slice(3)}` : city.startsWith("Les ") ? `aux ${city.slice(4)}` : `à ${city}`);
const placeFr = (v: VisiteEquipe) => `${v.ville ? atFr(v.ville) + ", " : ""}${/^chez /i.test(v.client) ? v.client.replace(/^chez/i, "chez") : `chez ${v.client}`}`;
const placeEn = (v: VisiteEquipe) => `${v.ville ? `in ${v.ville}, ` : ""}at ${v.client}`;
const join = (list: string[], and: string) => (list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} ${and} ${list[list.length - 1]}`);
/** One visit in full, several in short: the detail is in the proof. */
const listFr = (visits: VisiteEquipe[]) => join(visits.map((v) => `de ${start(v.creneau)} à ${end(v.creneau)} ${visits.length > 1 && v.ville ? atFr(v.ville) : placeFr(v)}`), "et");
const listEn = (visits: VisiteEquipe[]) => join(visits.map((v) => `from ${start(v.creneau)} to ${end(v.creneau)} ${visits.length > 1 && v.ville ? `in ${v.ville}` : placeEn(v)}`), "and");

type Said = Pick<ReponseEquipe, "genre" | "fr" | "en"> & Partial<ReponseEquipe>;

/**
 * Answers one question about one day. Bounded, read only.
 * « Quand Charlotte finit à Clichy ? », « Où est Thomas ? », « Qui est libre à 14 h ? »
 */
export function demanderEquipe(texte: unknown, date?: unknown): ReponseEquipe {
  const day = checkDate(date);
  if (typeof texte !== "string" || texte.trim() === "") throw new RequestError("question_vide", "Pose une question sur l'équipe.");
  if (texte.length > QUESTION_MAX) throw new RequestError("question_trop_longue", `La question est trop longue : ${QUESTION_MAX} caractères au plus.`);
  const say = (s: Said): ReponseEquipe => ({ date: day, preuves: [], choix: [], libres: [], ...s });
  const ask = (fr: string, en: string, more: Partial<ReponseEquipe> = {}) => say({ genre: "question", fr, en, ...more });

  const text = words(texte);
  const { membres } = equipe(day);
  const team = parisTeam(day);
  const firstNames = new Set(team.map((t) => norm(t.prenom)));

  if (otherDay(text, day))
    return ask(
      `Je réponds pour le ${dayFr(day)}. Choisis un autre jour en haut, puis repose ta question.`,
      `I answer for ${dayEn(day)}. Pick another day at the top, then ask again.`,
    );
  if (/ (meilleure?s?|pires?|classement|classe|notes?|score|performan\w*|plus (?:rapide|lent)e?s?) /.test(text))
    return ask(
      "Prome ne compare pas et ne note pas les personnes. Demande où est quelqu'un, quand finit sa visite, ou qui est libre.",
      "PROME does not compare or rate people. Ask where someone is, when a visit ends, or who is free.",
    );

  const all = membres.flatMap((m) => m.visites);
  const { cities, said: citySaid } = citiesIn(text);
  const noCity = citySaid ? text.replace(` ${citySaid} `, " ") : text;
  const { ids: clients, said: clientSaid } = clientsIn(noCity, all);
  // A first name inside the name of a client is not a person.
  const rest = clientSaid ? noCity.replace(` ${clientSaid} `, " ") : noCity;
  const placeUnknown = cities.size === 0 && clients.size === 0 && unknownPlace(texte, firstNames);
  const placeSaid = cities.size > 0 || clients.size > 0 || placeUnknown;
  const inPlace = (v: VisiteEquipe) =>
    !placeUnknown && (cities.size === 0 || (v.ville !== null && cities.has(v.ville))) && (clients.size === 0 || clients.has(v.id));

  const codes = new Set([...texte.matchAll(/\bE\d{3}\b/gi)].map((m) => m[0].toUpperCase()));
  const named = [...firstNames].filter((n) => has(rest, n));
  const hour = hourIn(texte);
  const slot = hour === null ? null : (CRENEAUX.find((c) => minutes(start(c)) <= hour && hour < minutes(end(c))) ?? null);
  const clock = hour === null ? "" : `${Math.floor(hour / 60)} h${hour % 60 ? ` ${String(hour % 60).padStart(2, "0")}` : ""}`;
  const clockEn = hour === null ? "" : `${String(Math.floor(hour / 60)).padStart(2, "0")}:${String(hour % 60).padStart(2, "0")}`;
  const wantsFree = / (libres?|disponibles?|dispos?) /.test(text);
  const offHoursFr = `${clock} est en dehors des créneaux du planning : ${CRENEAUX.join(", ")}.`;
  const offHoursEn = `${clockEn} is outside the planning slots: ${CRENEAUX.join(", ")}.`;

  // ----- nobody is named -----
  if (named.length === 0 && codes.size === 0) {
    if (wantsFree) {
      if (hour === null) return ask("À quelle heure ? Par exemple : « Qui est libre à 14 h ? »", "At what time? For example: “Qui est libre à 14 h ?”");
      if (!slot) return ask(offHoursFr, offHoursEn);
      const libres = membres
        .filter((m) => m.creneauxLibres.includes(slot))
        .map(({ matricule, prenom }) => ({ matricule, prenom }))
        .sort((a, b) => a.prenom.localeCompare(b.prenom, "fr") || a.matricule.localeCompare(b.matricule));
      return say({
        genre: "reponse",
        fr: `À ${clock}, ${libres.length} techniciens présents sur ${membres.length} n'ont pas de visite prévue, sur le créneau ${slot}. C'est le planning : Prome ne sait pas encore si quelqu'un a du retard.`,
        en: `At ${clockEn}, ${libres.length} of the ${membres.length} technicians at work have no visit planned in the ${slot} slot. This is the planning: PROME does not know yet whether anyone is running late.`,
        libres,
      });
    }
    // « Qui est à Clichy ? »
    const there = placeSaid && !placeUnknown ? membres.flatMap((m) => m.visites.filter(inPlace).map((visite) => ({ matricule: m.matricule, prenom: m.prenom, visite }))) : [];
    if (/ qui /.test(text) && there.length > 0)
      return say({
        genre: "reponse",
        fr: `${join(there.map((p) => `${p.prenom} (${p.visite.creneau})`), "et")}, au planning du ${dayFr(day)}. ${LIMIT_FR}`,
        en: `${join(there.map((p) => `${p.prenom} (${p.visite.creneau})`), "and")}, in the planning of ${dayEn(day)}. ${LIMIT_EN}`,
        preuves: there,
      });
    if (/ qui /.test(text) && placeSaid)
      return say({
        genre: "reponse",
        fr: `Aucune visite de l'équipe de Paris n'est prévue à cet endroit le ${dayFr(day)}. ${LIMIT_FR}`,
        en: `No visit of the Paris team is planned there on ${dayEn(day)}. ${LIMIT_EN}`,
      });
    return ask(
      "Je ne reconnais aucun prénom de l'équipe de Paris. De qui parles-tu ?",
      "I do not recognise any first name of the Paris team. Who do you mean?",
    );
  }

  // ----- who is meant: one person for each first name, or a question -----
  const visitsOf = (matricule: string) => membres.find((m) => m.matricule === matricule)?.visites ?? [];
  const people: Technician[] = team.filter((t) => codes.has(t.matricule));
  if (people.length < codes.size)
    return ask("Ce matricule n'est pas dans l'équipe de Paris. De qui parles-tu ?", "This staff number is not in the Paris team. Who do you mean?");
  for (const name of named) {
    const same = team.filter((t) => norm(t.prenom) === name);
    if (same.some((t) => codes.has(t.matricule))) continue;
    // The place named in the question can settle it: one visit there, one person.
    const there = placeSaid ? same.filter((t) => visitsOf(t.matricule).some(inPlace)) : [];
    const kept = same.length === 1 ? same : there.length === 1 ? there : null;
    if (!kept) {
      const choix = (there.length > 1 ? there : same).map((t) => {
        const visits = visitsOf(t.matricule);
        const here = isWorking(t.matricule, day);
        const metier = METIER[t.poste];
        return {
          matricule: t.matricule,
          prenom: t.prenom,
          metier,
          fr: `${metier}, ${!here ? "absent ce jour-là" : visits.length === 0 ? "aucune visite" : join(visits.map((v) => `${v.creneau} ${v.ville ? atFr(v.ville) : placeFr(v)}`), "et")}`,
          en: `${METIER_EN[metier]}, ${!here ? "not at work that day" : visits.length === 0 ? "no visit" : join(visits.map((v) => `${v.creneau} ${v.ville ? `in ${v.ville}` : placeEn(v)}`), "and")}`,
        };
      });
      const nobodyFr = placeSaid && there.length === 0 ? "Aucune visite à ce nom n'est prévue à cet endroit. " : "";
      const nobodyEn = placeSaid && there.length === 0 ? "No visit under that name is planned there. " : "";
      const { prenom } = same[0];
      return ask(
        `${nobodyFr}${choix.length} personnes de l'équipe s'appellent ${prenom}. Laquelle ?`,
        `${nobodyEn}${choix.length} people in the team are called ${prenom}. Which one?`,
        { choix },
      );
    }
    people.push(...kept);
  }

  // ----- one sentence for each person -----
  const ends = / (fini\w*|termin\w*|fin|jusqu) /.test(text);
  const fr: string[] = [];
  const en: string[] = [];
  const preuves: ReponseEquipe["preuves"] = [];
  for (const t of people) {
    const prove = (visits: VisiteEquipe[]) => preuves.push(...visits.map((visite) => ({ matricule: t.matricule, prenom: t.prenom, visite })));
    const visits = visitsOf(t.matricule);
    if (!isWorking(t.matricule, day)) {
      fr.push(`${t.prenom} ne travaille pas le ${dayFr(day)}.`);
      en.push(`${t.prenom} is not at work on ${dayEn(day)}.`);
      continue;
    }
    if (visits.length === 0) {
      fr.push(`${t.prenom} est au travail le ${dayFr(day)}, sans visite prévue.`);
      en.push(`${t.prenom} is at work on ${dayEn(day)}, with no visit planned.`);
      continue;
    }
    const there = visits.filter(inPlace);
    if (placeSaid && there.length === 0) {
      fr.push(`Aucune visite de ${t.prenom} n'est prévue à cet endroit le ${dayFr(day)}. Au planning : ${listFr(visits)}.`);
      en.push(`No visit of ${t.prenom} is planned there on ${dayEn(day)}. In the planning: ${listEn(visits)}.`);
      prove(visits);
      continue;
    }
    if (hour !== null && !slot) return ask(offHoursFr, offHoursEn);
    if (slot && !ends) {
      const then = there.filter((v) => v.creneau === slot);
      if (then.length === 0) {
        fr.push(`À ${clock}, ${t.prenom} n'a pas de visite prévue${placeSaid ? " à cet endroit" : ""}. Au planning : ${listFr(visits)}.`);
        en.push(`At ${clockEn}, ${t.prenom} has no visit planned${placeSaid ? " there" : ""}. In the planning: ${listEn(visits)}.`);
        prove(visits);
      } else {
        fr.push(`À ${clock}, ${t.prenom} est en visite ${join(then.map(placeFr), "et")}, jusqu'à ${end(slot)}.`);
        en.push(`At ${clockEn}, ${t.prenom} is on a visit ${join(then.map(placeEn), "and")}, until ${end(slot)}.`);
        prove(then);
      }
      continue;
    }
    if (ends) {
      const last = there[there.length - 1].creneau;
      const final = there.filter((v) => v.creneau === last);
      const several = !placeSaid && visits.length > final.length;
      fr.push(`${t.prenom} finit ${several ? "sa dernière visite " : ""}à ${end(last)}, ${join(final.map(placeFr), "et")}.`);
      en.push(`${t.prenom} finishes ${several ? "the last visit " : ""}at ${end(last)}, ${join(final.map(placeEn), "and")}.`);
      prove(final);
    } else {
      fr.push(`${t.prenom} est en visite ${listFr(there)}.`);
      en.push(`${t.prenom} is on a visit ${listEn(there)}.`);
      prove(there);
    }
  }
  if (preuves.some((p) => p.visite.attendPiece)) {
    fr.push("Une pièce est encore attendue : la visite peut bouger.");
    en.push("A part is still on its way: the visit may move.");
  }
  return say({ genre: "reponse", fr: [...fr, LIMIT_FR].join(" "), en: [...en, LIMIT_EN].join(" "), preuves });
}

/** Body of POST /api/equipe: { "texte": "...", "date"?: "YYYY-MM-DD" }. */
export function repondre(body: unknown): ReponseEquipe {
  if (typeof body !== "object" || body === null || Array.isArray(body)) throw new RequestError("entree_invalide", "Envoie une question dans « texte ».");
  const { texte, date } = body as { texte?: unknown; date?: unknown };
  return demanderEquipe(texte, date);
}
