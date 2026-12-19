// POST /api/propositions, without HTTP: validates the request, ranks 3 parts, finds where they are,
// proposes a technician. Pure calculation on the dataset. Only the similar breakdowns, shown next to it,
// use a model (bge-m3, on the Mac), and the words of the client when the Mac does not answer.
import {
  getClient,
  getMachine,
  getPart,
  getPartLocations,
  getPlannedVisits,
  getTechnicians,
  getVanStockLines,
  getVisitsOfMachine,
  isWorking,
} from "../data/index.ts";
import type { Site } from "../data/index.ts";
import type {
  Etape,
  Fiche,
  PieceCamion,
  PieceDisponibilite,
  PieceProposee,
  PropositionsResponse,
  RegleLecon,
} from "../api/types.ts";
import { runsOnMac } from "./call/mac.ts";
import { RequestError } from "./errors.ts";
import { checkLessons } from "./learning/correction.ts";
import { YEAR2_START } from "./learning/exam.ts";
import { infosAt } from "./learning/history.ts";
import { learnedSettings, lessonsFor } from "./learning/journal.ts";
import { BASE } from "./learning/model.ts";
import { rankParts } from "./parts.ts";
import type { RankedPart, SimilarCase } from "./parts.ts";
import { countReadable, similarBreakdowns } from "./similar/index.ts";
import type { MacCase, SimilarQuestion } from "./similar/index.ts";
import { measured, measuredAsync, plural } from "./steps.ts";
import { chooseTechnician, recurrenceOf } from "./technician.ts";
import { buildOptions } from "./options.ts";

export { RequestError };
export const DEFAULT_DATE = "2026-12-01";
export const MAX_BODY_BYTES = 16_000;

const DATE_RX = /^\d{4}-\d{2}-\d{2}$/;
const SLOT_RX = /^\d{2}:\d{2}-\d{2}:\d{2}$/;

function str(v: unknown, field: string, max: number): string | null {
  if (v === null || v === undefined) return null;
  if (typeof v !== "string") throw new RequestError("entree_invalide", `Le champ « ${field} » doit être un texte.`);
  if (v.length > max) throw new RequestError("entree_trop_longue", `Le champ « ${field} » dépasse ${max} caractères.`, 413);
  return v;
}

export interface CheckedRequest {
  fiche: Fiche;
  date: string;
  creneau: string | null;
  /** The words of the whole call. Only read to find similar breakdowns, when the symptom is empty. */
  transcription?: string | null;
  similar?: SimilarCase[];
  /** Rules drawn from corrections. Their verdict is computed again before use. */
  rules?: RegleLecon[];
}

/** Checks the call sheet. Shared with `POST /api/decisions`. */
export function checkFiche(f: unknown): Fiche {
  if (typeof f !== "object" || f === null || Array.isArray(f))
    throw new RequestError("entree_invalide", "Il manque la fiche de l'appel.");
  const fr = f as Record<string, unknown>;

  let client: Fiche["client"] = null;
  if (fr.client !== null && fr.client !== undefined) {
    if (typeof fr.client !== "object") throw new RequestError("entree_invalide", "Le client de la fiche est mal formé.");
    const c = fr.client as Record<string, unknown>;
    const id = str(c.id, "client.id", 40);
    if (!id) throw new RequestError("entree_invalide", "Le client de la fiche n'a pas d'identifiant.");
    client = { id, nom: str(c.nom, "client.nom", 200) ?? "", ville: str(c.ville, "client.ville", 100), sousContrat: c.sousContrat === true };
  }
  let machine: Fiche["machine"] = null;
  if (fr.machine !== null && fr.machine !== undefined) {
    if (typeof fr.machine !== "object") throw new RequestError("entree_invalide", "La machine de la fiche est mal formée.");
    const m = fr.machine as Record<string, unknown>;
    const id = str(m.id, "machine.id", 40);
    if (!id) throw new RequestError("entree_invalide", "La machine de la fiche n'a pas d'identifiant.");
    machine = { id, type: str(m.type, "machine.type", 100), marque: str(m.marque, "machine.marque", 100) };
  }
  return { client, machine, symptome: str(fr.symptome, "symptome", 500) };
}

/** Checks the body of the request. Throws a RequestError with a simple French message. */
export function checkRequest(body: unknown): CheckedRequest {
  if (typeof body !== "object" || body === null || Array.isArray(body))
    throw new RequestError("entree_invalide", "Envoie un objet JSON avec une fiche.");
  const b = body as Record<string, unknown>;
  const fiche = checkFiche(b.fiche);

  const date = str(b.date, "date", 10) ?? DEFAULT_DATE;
  if (!DATE_RX.test(date) || Number.isNaN(Date.parse(date + "T00:00:00Z")))
    throw new RequestError("date_invalide", "La date doit être au format AAAA-MM-JJ.");
  const creneau = str(b.creneau, "creneau", 11);
  if (creneau !== null && !SLOT_RX.test(creneau))
    throw new RequestError("creneau_invalide", "Le créneau doit ressembler à 08:00-10:00.");

  const rules = checkLessons(b.lecons);

  let similar: SimilarCase[] | undefined;
  if (b.similaires !== undefined) {
    if (!Array.isArray(b.similaires) || b.similaires.length > 100)
      throw new RequestError("entree_invalide", "Les cas proches doivent être une liste de 100 au plus.");
    similar = b.similaires.map((s) => {
      const o = s as Record<string, unknown>;
      if (typeof o?.ref !== "string" || typeof o?.distance !== "number" || !Number.isFinite(o.distance))
        throw new RequestError("entree_invalide", "Un cas proche doit avoir une référence et une distance.");
      return { ref: o.ref.slice(0, 40), distance: o.distance };
    });
  }
  return { fiche, date, creneau, transcription: str(b.transcription, "transcription", 2000), similar, rules };
}

function availability(
  magasin: { site: string; quantite: number },
  autre: { site: string; quantite: number },
  camions: PieceCamion[],
): PieceDisponibilite {
  if (magasin.quantite > 0)
    return { statut: "magasin", texte: `En stock à ${magasin.site} (${magasin.quantite})` };
  const here = camions.find((c) => c.site === magasin.site);
  if (here) return { statut: "camion", texte: `Pas en magasin. Dans le camion de ${here.prenom} (${here.quantite})` };
  if (autre.quantite > 0)
    return { statut: "autre_site", texte: `Seulement à ${autre.site} (${autre.quantite}), magasin de l'autre site` };
  if (camions.length > 0) {
    const c = camions[0];
    return { statut: "autre_site", texte: `Seulement dans le camion de ${c.prenom}, à ${c.site} (${c.quantite}), autre site` };
  }
  return { statut: "indisponible", texte: "Introuvable : magasins vides, aucun camion de présent. À commander." };
}

function empty(date: string, raison: string): PropositionsResponse {
  return {
    moteur: "cloud",
    date,
    pieces: [],
    technicien: null,
    options: [],
    casSemblables: 0,
    recurrence: null,
    leconsAppliquees: [],
    raison,
  };
}

/** Asks the Mac for past breakdowns close in meaning. Null when it does not answer in time. */
export type AskMac = (q: SimilarQuestion) => Promise<MacCase[] | null>;

/**
 * The whole answer of the route: the proposal, the past breakdowns that sound the same, and the steps.
 * The similar breakdowns are shown. They never change the three parts: measured, they bring no clear gain.
 */
export async function answerProposal(req: CheckedRequest, askMac: AskMac): Promise<PropositionsResponse> {
  const etapes: Etape[] = [];
  const machine = req.fiche.machine ? getMachine(req.fiche.machine.id) : null;
  // A call said in unusual words often leaves the symptom empty: the whole call then speaks for itself.
  const symptom = req.fiche.symptome?.trim() || req.transcription?.trim();
  // The same rule as every route: "mac" when the model used ran there, or when this site runs there.
  const engine = async (byMac: boolean): Promise<Pick<PropositionsResponse, "moteur" | "moteurDetail">> => ({
    moteur: byMac || (await runsOnMac()) ? "mac" : "cloud",
    moteurDetail: byMac ? "modele_local" : "regles",
  });
  if (!machine?.type || !symptom)
    return { ...proposer(req, etapes), ...(await engine(false)), pannesSemblables: [], etapes };
  const q: SimilarQuestion = { symptom, type: machine.type, marque: machine.marque, before: req.date };
  // The Mac works while the rest is computed here.
  const asked = askMac(q).catch(() => null);
  const proposal = proposer(req, etapes);
  const { list: pannesSemblables, byMac } = await measuredAsync(
    etapes,
    "Pannes semblables",
    async () => similarBreakdowns(q, await asked),
    ({ list, byMac: n }) => ({
      detail: `${plural(list.length, "trouvée")} ${n === 0 ? "par les mots" : n === list.length ? "par le sens, sur le Mac" : `dont ${n} sur le Mac`}`,
      lignes: countReadable(q),
    }),
  );
  return { ...proposal, ...(await engine(byMac > 0)), pannesSemblables, etapes };
}

/** The proposal for a checked request. `etapes` receives what was read. */
export function proposer(req: CheckedRequest, etapes: Etape[] = []): PropositionsResponse {
  const { fiche, date } = req;
  const machine = fiche.machine ? getMachine(fiche.machine.id) : null;
  if (!machine) return empty(date, "Machine inconnue : aucune pièce proposée.");
  if (!machine.type || !machine.marque)
    return empty(date, "Type ou marque de la machine inconnu : aucune pièce proposée.");

  // What Prome learned on year 1 is not used for a proposal dated in year 1.
  const settings = date >= YEAR2_START ? learnedSettings() : BASE;
  const lessons = lessonsFor(machine, fiche.symptome, req.rules ?? [], settings);
  const { type, marque } = machine;
  const { ranked, nbCas } = measured(
    etapes,
    "Pannes passées",
    () =>
      rankParts({
        type,
        marque,
        symptome: fiche.symptome,
        before: date,
        similar: req.similar,
        settings,
        infos:
          settings.infos.length > 0
            ? infosAt(machine, getClient(machine.clientId), getVisitsOfMachine(machine.id), date, {
                priorite: null,
                contrat: getClient(machine.clientId)?.sousContrat ?? false,
              })
            : undefined,
        first: lessons.first,
      }),
    (r) => ({ detail: `${plural(r.nbCas, "panne")} sur ${type} ${marque}`, lignes: r.nbLues }),
  );
  if (ranked.length === 0)
    return { ...empty(date, `Aucun cas passé pour ${machine.type} ${machine.marque} avant le ${date}.`), casSemblables: nbCas };

  const clientSite: Site = (fiche.client && getClient(fiche.client.id)?.site) || machine.site;
  const otherSite: Site = clientSite === "Gennevilliers" ? "Vénissieux" : "Gennevilliers";
  const techs = new Map(getTechnicians().map((t) => [t.matricule, t]));

  const locate = (r: RankedPart): PieceProposee => {
    const loc = getPartLocations(r.ref);
    const stock = (s: Site) => ({ site: s, quantite: loc.magasins.find((m) => m.site === s)?.quantite ?? 0 });
    const magasin = stock(clientSite);
    const autreSite = stock(otherSite);
    const camions: PieceCamion[] = loc.camions
      .filter((c) => c.prenom !== null && c.site !== null && techs.get(c.matricule)?.actif && isWorking(c.matricule, date))
      .map((c) => ({ matricule: c.matricule, prenom: c.prenom as string, site: c.site as string, quantite: c.quantite }))
      .sort((a, b) => Number(b.site === clientSite) - Number(a.site === clientSite) || a.matricule.localeCompare(b.matricule))
      .slice(0, 3);
    return {
      ref: r.ref,
      libelle: getPart(r.ref)?.libelle ?? r.ref,
      casSemblables: r.casSemblables,
      casAutresMarques: r.casAutresMarques,
      magasin,
      autreSite,
      camions,
      disponibilite: availability(magasin, autreSite, camions),
    };
  };
  const pieces = measured(etapes, "Stocks", () => ranked.map(locate), (p) => ({
    detail: `${plural(p.length, "pièce cherchée", "pièces cherchées")} dans les 2 magasins et les camions`,
    lignes: getVanStockLines().length,
  }));

  const recurrence = measured(etapes, "Visites", () => recurrenceOf(machine.id, date), (r) => ({
    detail: r?.motif ?? "La panne ne revient pas",
    lignes: getVisitsOfMachine(machine.id).length,
  }));
  const parts = pieces.map((p, i) => ({ ref: p.ref, libelle: p.libelle, score: ranked[i].score }));
  const { choice, raison, options } = measured(
    etapes,
    "Planning",
    () => {
      const at = { site: clientSite, date, creneau: req.creneau, parts };
      const chosen = chooseTechnician({ ...at, recurrent: recurrence !== null });
      const advised = chosen.choice;
      if (!advised) return { ...chosen, options: [] };
      const about = { machineId: machine.id, machineType: type };
      return {
        ...chosen,
        options: buildOptions({ ...at, ...about, conseille: advised.matricule, raisonsConseille: advised.raisons }),
      };
    },
    (r) => ({
      detail: r.raison ?? `${plural(r.options.length, "technicien proposé", "techniciens proposés")} à ${clientSite}`,
      lignes: getPlannedVisits(date).length,
    }),
  );
  return {
    moteur: "cloud",
    date,
    pieces,
    technicien: choice,
    options,
    casSemblables: nbCas,
    recurrence,
    leconsAppliquees: lessons.applied,
    raison,
  };
}
