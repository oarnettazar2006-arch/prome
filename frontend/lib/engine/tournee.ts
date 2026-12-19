// The day of one technician: the planned visits, and what the files say is in the van.
// Facts only. No score of a person, and nothing is ever written in a company tool:
// what the technician corrects on the phone stays on the phone.
import {
  getClient,
  getMachine,
  getPart,
  getParts,
  getPlannedVisits,
  getTechnicians,
  getVanStockLines,
  isWorking,
} from "../data/index.ts";
import type { PlannedVisit, Technician } from "../data/index.ts";
import type { FicheMachine, JourneeResponse, PieceDuCamion, VisiteDuJour } from "../api/types.ts";
import { RequestError } from "./errors.ts";
import { DEFAULT_DATE } from "./propositions.ts";

const TRADES: Record<string, JourneeResponse["technicien"]["metier"]> = {
  "Technicien frigoriste": "froid",
  "Technicien cuisine professionnelle": "cuisine",
};

const onTheRoad = (t: Technician, date: string) =>
  t.actif && t.poste in TRADES && (t.dateSortie === null || t.dateSortie > date);

function machineOf(id: string | null): FicheMachine | null {
  const m = id ? getMachine(id) : null;
  return m && { id: m.id, type: m.type, marque: m.marque };
}

const partOf = (ref: string) => ({ ref, libelle: getPart(ref)?.libelle ?? ref });

function visitOf(p: PlannedVisit): VisiteDuJour {
  return {
    id: p.id,
    creneau: p.creneau,
    client: { id: p.clientId, nom: getClient(p.clientId)?.nom ?? p.clientNom, ville: getClient(p.clientId)?.ville ?? null },
    machine: machineOf(p.machineId),
    type: p.type,
    priorite: p.priorite,
    statut: p.statut,
    pieceAttendue: p.pieceAttendue ? partOf(p.pieceAttendue) : null,
    note: p.notes,
  };
}

/** A van and part pair can have two lines, the second with a target of 0: quantities add up, the largest target counts. */
function vanOf(matricule: string): PieceDuCamion[] {
  const van = new Map<string, PieceDuCamion>();
  for (const l of getVanStockLines()) {
    if (l.matricule !== matricule) continue;
    const known = van.get(l.ref) ?? { ...partOf(l.ref), quantite: 0, cible: 0 };
    van.set(l.ref, { ...known, quantite: known.quantite + l.quantite, cible: Math.max(known.cible, l.cible ?? 0) });
  }
  return [...van.values()].sort((a, b) => a.libelle.localeCompare(b.libelle, "fr"));
}

/** `machineId`: the machine of a visit that the planner has just sent. It is not in the planning file yet. */
export function journee(matricule: string, askedDate: string | null, machineId: string | null): JourneeResponse {
  if (!/^E\d{3}$/.test(matricule)) throw new RequestError("identifiant_invalide", "Le matricule doit être au format E073.");
  // No day asked: the next one with a planned visit. A visit that was just sent is for the day of the export.
  const next = machineId
    ? undefined
    : getPlannedVisits()
        .filter((p) => p.technicien === matricule && p.date >= DEFAULT_DATE)
        .map((p) => p.date)
        .sort()[0];
  const date = askedDate ?? next ?? DEFAULT_DATE;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)))
    throw new RequestError("date_invalide", "La date doit être au format AAAA-MM-JJ.");
  const all = getTechnicians();
  const me = all.find((t) => t.matricule === matricule && onTheRoad(t, date));
  if (!me) throw new RequestError("technicien_inconnu", "Ce technicien n'est pas dans l'équipe ce jour-là.", 404);

  const sent = machineId ? getMachine(machineId) : null;
  if (machineId && !sent) throw new RequestError("machine_inconnue", "Cette machine n'est pas dans le parc.", 404);
  const client = sent ? getClient(sent.clientId) : null;

  return {
    technicien: { matricule, prenom: me.prenom, site: me.site, metier: TRADES[me.poste] },
    date,
    present: isWorking(matricule, date),
    visites: getPlannedVisits(date)
      .filter((p) => p.technicien === matricule)
      .sort((a, b) => a.creneau.localeCompare(b.creneau))
      .map(visitOf),
    visiteEnvoyee: sent && {
      id: `appel-${sent.id}`,
      creneau: null,
      client: { id: sent.clientId, nom: client?.nom ?? sent.clientId, ville: client?.ville ?? null },
      machine: machineOf(sent.id),
      type: "depannage",
      priorite: null,
      statut: "envoyee",
      pieceAttendue: null,
      note: null,
    },
    camion: vanOf(matricule),
    catalogue: getParts().map(({ ref, libelle }) => ({ ref, libelle })),
    collegues: all
      .filter((t) => onTheRoad(t, date) && t.site === me.site && isWorking(t.matricule, date))
      .map((t) => ({ matricule: t.matricule, prenom: t.prenom }))
      .sort((a, b) => a.prenom.localeCompare(b.prenom, "fr")),
  };
}
