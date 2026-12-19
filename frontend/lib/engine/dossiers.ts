// Shared job files: what the planner accepts on the computer shows up on the technician's phone.
// The Mac keeps them (mac/dossiers.py), as ids only. Names and places are read again from the dataset here.
import type { Dossier, DossiersResponse } from "../api/types.ts";
import { getClient, getMachine, getPart, getTechnicians } from "../data/index.ts";
import { shared } from "../shared.ts";
import { askMacFiles, type MacAnswer } from "./call/mac.ts";
import { isOnStage } from "./caller.ts";
import { RequestError } from "./errors.ts";

const TIMEOUT_MS = 3_000;
const LIST_MEMORY_MS = 5_000;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const SLOT = /^\d{2}:\d{2}-\d{2}:\d{2}$/;

/** The phone finds everything again from this link, even without the Mac. With a person, it opens their day. */
export const linkOf = (machineId: string, date: string, matricule?: unknown): string =>
  `${typeof matricule === "string" ? `/tournee?tech=${encodeURIComponent(matricule)}&` : "/technicien?"}machine=${encodeURIComponent(machineId)}&date=${encodeURIComponent(date)}`;

/** The Mac is off, or gets too many requests: the route says which, and gives the link when it can. */
export class NoSharedFiles extends Error {
  readonly lien: string | null;

  constructor(lien: string | null, busy = false) {
    super(busy ? "mac_occupe" : "mac_injoignable");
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
    lien: linkOf(machine.id, raw.date, person?.matricule),
  };
}

/** The last list of each side. However many phones ask, the tunnel carries one request every 5 s. */
const last = shared("files", () => ({
  stage: null as { until: number; answer: Promise<MacAnswer | null> } | null,
  public: null as { until: number; answer: Promise<MacAnswer | null> } | null,
}));
const side = (): "stage" | "public" => (isOnStage() ? "stage" : "public");

function listOfTheMac(): Promise<MacAnswer | null> {
  const known = last[side()];
  if (known && Date.now() < known.until) return known.answer;
  const answer = askMacFiles(TIMEOUT_MS);
  last[side()] = { until: Date.now() + LIST_MEMORY_MS, answer };
  return answer;
}

/** Forgets the lists kept in memory. For tests. */
export const forgetFiles = (): void => void Object.assign(last, { stage: null, public: null });

export async function keepDossier(body: unknown): Promise<DossiersResponse> {
  const job = check(body);
  const answer = await askMacFiles(TIMEOUT_MS, { json: job });
  const dossier = answer?.status === 201 ? describe(answer.data) : null;
  if (!dossier) throw new NoSharedFiles(linkOf(job.machineId, job.date, job.technicien), answer?.status === 503);
  last[side()] = null; // the next phone sees it at once
  return { moteur: "mac", dossiers: [dossier] };
}

/** Filters: `machine`, `technicien`, `date`. Newest first, 50 at most. */
export async function findDossiers(search: URLSearchParams): Promise<DossiersResponse> {
  const [machine, matricule, date] = ["machine", "technicien", "date"].map((name) => search.get(name));
  if (machine !== null) known(getMachine(machine), "Cette machine n'est pas dans le parc.");
  if (matricule !== null) known(technician(matricule), "Ce technicien n'est pas dans l'équipe.");
  if (date !== null && !isDay(date)) throw invalid("La date doit être au format AAAA-MM-JJ.");
  const answer = await listOfTheMac();
  if (answer?.status !== 200 || !Array.isArray(answer.data.dossiers))
    throw new NoSharedFiles(machine !== null && date !== null ? linkOf(machine, date) : null, answer?.status === 503);
  const wanted = (d: Dossier) =>
    (machine === null || d.machine.id === machine) &&
    (matricule === null || d.technicien?.matricule === matricule) &&
    (date === null || d.date === date);
  return { moteur: "mac", dossiers: answer.data.dossiers.flatMap((raw) => describe(raw) ?? []).filter(wanted).slice(0, 50) };
}
