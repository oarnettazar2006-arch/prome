// Picks a technician for a visit. Rules, in this order:
// 1. same site as the client, 2. present that day, 3. not already booked on the slot,
// 4. a probable part on board, 5. senior or confirmed first when the fault comes back.
// Having already seen the machine or the brand is NOT used: our tests show it does not help.
// No score and no success rate of a technician is ever computed or returned.
import { getPartLocations, getPlannedVisits, getTechnicians, getVisitsOfMachine, isWorking } from "../data/index.ts";
import type { Site, Technician } from "../data/index.ts";

export interface TechInput {
  site: Site;
  /** "YYYY-MM-DD" */
  date: string;
  /** "HH:MM-HH:MM". Without it the planning slot is not checked. */
  creneau?: string | null;
  /** Probable parts, most probable first, with a label for the reasons. */
  parts: { ref: string; libelle: string }[];
  /** The same fault came back: senior and confirmed technicians first. */
  recurrent: boolean;
}

export interface TechChoice {
  matricule: string;
  prenom: string;
  raisons: string[];
}

const DISPATCH = new Set(["Technicien frigoriste", "Technicien cuisine professionnelle"]);
const LEVEL: Record<string, number> = { senior: 2, confirmé: 2, junior: 1 };

/** True when a finished breakdown or return visit on this machine happened in the 90 days before `date`. */
export function isRecurrent(machineId: string | null, date: string): boolean {
  if (!machineId) return false;
  const limit = new Date(Date.parse(date + "T00:00:00Z") - 90 * 86400000).toISOString().slice(0, 10);
  return getVisitsOfMachine(machineId).some(
    (v) =>
      v.date !== null &&
      v.date < date &&
      v.date >= limit &&
      v.statut === "terminee" &&
      (v.type === "depannage" || v.type === "revisite"),
  );
}

export function chooseTechnician(input: TechInput): { choice: TechChoice | null; raison: string | null } {
  const active = getTechnicians().filter(
    (t) => t.actif && DISPATCH.has(t.poste) && (t.dateSortie === null || t.dateSortie > input.date),
  );
  const present = active.filter((t) => isWorking(t.matricule, input.date));
  if (present.length === 0) return { choice: null, raison: "Aucun technicien présent ce jour-là." };

  const planned = getPlannedVisits(input.date);
  const busy = new Set(
    input.creneau ? planned.filter((p) => p.creneau === input.creneau && p.technicien).map((p) => p.technicien) : [],
  );
  const load = new Map<string, number>();
  for (const p of planned) if (p.technicien) load.set(p.technicien, (load.get(p.technicien) ?? 0) + 1);

  const free = present.filter((t) => !busy.has(t.matricule));
  if (free.length === 0) return { choice: null, raison: "Tous les techniciens présents sont pris sur ce créneau." };

  const sameSite = free.filter((t) => t.site === input.site);
  const pool = sameSite.length > 0 ? sameSite : free;
  const otherSite = sameSite.length === 0;

  // Parts on board: rank 0 is the most probable part.
  const onBoard = new Map<string, number[]>();
  input.parts.forEach((p, rank) => {
    for (const c of getPartLocations(p.ref).camions) {
      const a = onBoard.get(c.matricule);
      if (a) a.push(rank);
      else onBoard.set(c.matricule, [rank]);
    }
  });

  const ranked = pool
    .map((t) => ({ t, ranks: onBoard.get(t.matricule) ?? [] }))
    .sort(
      (a, b) =>
        b.ranks.length - a.ranks.length ||
        (a.ranks[0] ?? 9) - (b.ranks[0] ?? 9) ||
        (input.recurrent ? levelOf(b.t) - levelOf(a.t) : 0) ||
        (load.get(a.t.matricule) ?? 0) - (load.get(b.t.matricule) ?? 0) ||
        a.t.matricule.localeCompare(b.t.matricule),
    );
  const best = ranked[0];

  const raisons: string[] = [];
  raisons.push(otherSite ? `Autre site (${best.t.site}) : personne de libre sur le site du client` : "Même site que le client");
  raisons.push("Présent ce jour");
  if (input.creneau) raisons.push("Libre sur le créneau");
  if (best.ranks.length > 0) {
    const labels = best.ranks.map((r) => input.parts[r].libelle);
    raisons.push(`A en camion : ${labels.join(", ")}`);
  }
  if (input.recurrent && levelOf(best.t) === 2) raisons.push(`Panne qui revient : niveau ${best.t.niveau}`);
  return { choice: { matricule: best.t.matricule, prenom: best.t.prenom, raisons }, raison: null };
}

function levelOf(t: Technician): number {
  return (t.niveau && LEVEL[t.niveau]) || 0;
}
