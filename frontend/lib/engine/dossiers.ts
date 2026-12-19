// Shared job files: what the planner accepts on the computer shows up on the technician's phone.
// The Mac keeps them (mac/dossiers.py), as ids only. Names and places are read again from the dataset here.
import type { Dossier, DossiersResponse } from "../api/types.ts";
import { getClient, getMachine, getPart, getTechnicians } from "../data/index.ts";
import { askMac } from "./call/mac.ts";
import { RequestError } from "./errors.ts";

const TIMEOUT_MS = 3_000;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const SLOT = /^\d{2}:\d{2}-\d{2}:\d{2}$/;

/** The phone finds everything again from this link, even without the Mac. */
export const linkOf = (machineId: string, date: string): string =>
  `/technicien?machine=${encodeURIComponent(machineId)}&date=${encodeURIComponent(date)}`;

/** The Mac is off: the route says it, and gives the link when it can. */
export class NoSharedFiles extends Error {
  readonly lien: string | null;

  constructor(lien: string | null) {
    super("mac_injoignable");
    this.lien = lien;
  }
}

const invalid = (message: string) => new RequestError("entree_invalide", message);
const known = <T>(value: T | null | undefined, message: string): T => {
  if (value === null || value === undefined) throw invalid(message);
  return value;
};
const technician = (matricule: unknown) => getTechnicians().find((t) => t.matricule === matricule && t.actif);
const isDay = (value: unknown): value is string =>
  typeof value === "string" && DAY.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));

/** Keeps only what exists in the dataset. The one free text is the caller's words for the breakdown, cut short. */
function check(body: unknown) {
  if (typeof body !== "object" || body === null) throw invalid("Envoie un objet JSON avec une machine et une date.");
  const b = body as Record<string, unknown>;
  const machine = known(typeof b.machineId === "string" ? getMachine(b.machineId) : null, "Cette machine n'est pas dans le parc.");
  if (!isDay(b.date)) throw invalid("La date doit être au format AAAA-MM-JJ.");
  if (b.creneau != null && !(typeof b.creneau === "string" && SLOT.test(b.creneau)))
    throw invalid("Le créneau doit ressembler à 08:00-10:00.");
  if (b.gravite != null && !["P1", "P2", "P3"].includes(b.gravite as string)) throw invalid("La gravité est P1, P2 ou P3.");
  if (b.technicien != null) known(technician(b.technicien), "Ce technicien n'est pas dans l'équipe.");
  if (b.symptome != null && typeof b.symptome !== "string") throw invalid("La panne doit être un texte.");
  const pieces = b.pieces ?? [];
  if (!Array.isArray(pieces) || pieces.length > 3) throw invalid("Trois pièces au plus.");
  for (const ref of pieces) known(typeof ref === "string" ? getPart(ref) : null, "Une pièce n'est pas au catalogue.");
  return {
    machineId: machine.id,
    date: b.date,
    creneau: b.creneau ?? null,
    symptome: (b.symptome as string | undefined)?.replace(/\s+/g, " ").trim().slice(0, 120) || null,
    gravite: b.gravite ?? null,
    technicien: b.technicien ?? null,
    pieces,
  };
}

/** A file of the Mac, with the names of today's dataset. `null` when its machine is unknown. */
function describe(raw: Record<string, unknown>): Dossier | null {
  const machine = typeof raw.machineId === "string" ? getMachine(raw.machineId) : null;
  if (!machine || !isDay(raw.date)) return null;
  const client = getClient(machine.clientId);
  const person = technician(raw.technicien);
  return {
    machine: { id: machine.id, type: machine.type, marque: machine.marque },
    client: client && { id: client.id, nom: client.nom, ville: client.ville, sousContrat: client.sousContrat },
    date: raw.date,
    creneau: (raw.creneau as string | null) ?? null,
    symptome: (raw.symptome as string | null) ?? null,
    gravite: (raw.gravite as Dossier["gravite"]) ?? null,
    technicien: person ? { matricule: person.matricule, prenom: person.prenom } : null,
    pieces: ((raw.pieces as string[]) ?? []).map((ref) => ({ ref, libelle: getPart(ref)?.libelle ?? ref })),
    accepteLe: String(raw.accepteLe ?? ""),
    lien: linkOf(machine.id, raw.date),
  };
}

export async function keepDossier(body: unknown): Promise<DossiersResponse> {
  const job = check(body);
  const answer = await askMac("/dossiers", TIMEOUT_MS, { json: job });
  const dossier = answer?.status === 201 ? describe(answer.data) : null;
  if (!dossier) throw new NoSharedFiles(linkOf(job.machineId, job.date));
  return { moteur: "mac", dossiers: [dossier] };
}

/** Filters: `machine`, `technicien`, `date`. Newest first. */
export async function findDossiers(search: URLSearchParams): Promise<DossiersResponse> {
  const [machine, matricule, date] = ["machine", "technicien", "date"].map((name) => search.get(name));
  if (machine !== null) known(getMachine(machine), "Cette machine n'est pas dans le parc.");
  if (matricule !== null) known(technician(matricule), "Ce technicien n'est pas dans l'équipe.");
  if (date !== null && !isDay(date)) throw invalid("La date doit être au format AAAA-MM-JJ.");
  const wanted = new URLSearchParams();
  if (machine !== null) wanted.set("machine", machine);
  if (matricule !== null) wanted.set("technicien", matricule);
  if (date !== null) wanted.set("date", date);
  const answer = await askMac(`/dossiers?${wanted}`, TIMEOUT_MS);
  if (answer?.status !== 200 || !Array.isArray(answer.data.dossiers))
    throw new NoSharedFiles(machine !== null && date !== null ? linkOf(machine, date) : null);
  return { moteur: "mac", dossiers: answer.data.dossiers.flatMap((raw) => describe(raw) ?? []) };
}
