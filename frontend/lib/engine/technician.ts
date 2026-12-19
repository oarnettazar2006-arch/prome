// Picks a technician for a visit. Rules, in this order:
// 1. same site as the client (never another site), 2. present that day, 3. not already booked on the slot,
// 4. probable parts on board (sum of their probabilities), 5. senior or confirmed first when the fault comes back.
// Having already seen the machine or the brand is NOT used: our tests show it does not help.
// No score and no success rate of a technician is ever computed or returned.
import { getPart, getPartLocations, getPlannedVisits, getTechnicians, getVisitsOfMachine, isWorking } from "../data/index.ts";
import type { Site, Technician } from "../data/index.ts";
import type { Recurrence } from "../api/types.ts";

export interface TechInput {
  site: Site;
  /** "YYYY-MM-DD" */
  date: string;
  /** "HH:MM-HH:MM". Without it the planning slot is not checked. */
  creneau?: string | null;
  /** Probable parts, with a label for the reasons and their probability weight (`score` of rankParts). */
  parts: { ref: string; libelle: string; score: number }[];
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
const SLOTS = ["08:00-10:00", "10:00-12:00", "13:30-15:30", "15:30-17:30"];

export type { Recurrence };

const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const monthYear = (d: string) => `${MONTHS[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`;
const shift = (date: string, days: number) => new Date(Date.parse(date + "T00:00:00Z") + days * 86400000).toISOString().slice(0, 10);

/** "Pompe de vidange Frigonord 142" becomes "Pompe de vidange". */
function familyLabel(ref: string): string {
  const p = getPart(ref);
  if (!p) return ref.split("-")[0];
  let l = p.libelle.replace(new RegExp(`\\s+${p.marque}\\s+\\d+$`, "i"), "");
  l = l.replace(/\s+\d+$/, "");
  return l;
}

/**
 * Does the fault come back on this machine, before `date`? Two rules:
 * - a finished breakdown or return visit in the 90 days before;
 * - a part family (first segment of the reference) replaced at least twice within 12 months,
 *   the last time less than 12 months ago. A replacement is a finished, resolved visit citing the part.
 */
export function recurrenceOf(machineId: string | null, date: string): Recurrence | null {
  if (!machineId) return null;
  const visits = getVisitsOfMachine(machineId).filter((v) => v.date !== null && v.date < date);
  const byFamily = new Map<string, { date: string; ref: string }[]>();
  for (const v of visits) {
    if (v.statut !== "terminee" || v.resultat !== "resolu") continue;
    for (const ref of v.piecesCitees) {
      const fam = ref.split("-")[0];
      const a = byFamily.get(fam) ?? [];
      a.push({ date: v.date as string, ref });
      byFamily.set(fam, a);
    }
  }
  const yearAgo = shift(date, -365);
  let best: { n: number; first: string; last: string; ref: string } | null = null;
  for (const list of byFamily.values()) {
    list.sort((a, b) => a.date.localeCompare(b.date));
    const last = list[list.length - 1];
    if (last.date < yearAgo) continue;
    const inWindow = list.filter((x) => x.date >= shift(last.date, -365));
    if (inWindow.length < 2) continue;
    if (!best || inWindow.length > best.n || (inWindow.length === best.n && last.date > best.last))
      best = { n: inWindow.length, first: inWindow[0].date, last: last.date, ref: last.ref };
  }
  if (best) {
    const label = familyLabel(best.ref);
    return {
      regle: "piece_repetee",
      nombre: best.n,
      motif: `${label} changé${label.toLowerCase().endsWith("e") ? "e" : ""} ${best.n} fois entre ${monthYear(best.first)} et ${monthYear(best.last)}`,
    };
  }
  const limit = shift(date, -90);
  const recent = visits.find(
    (v) =>
      (v.date as string) >= limit &&
      v.statut === "terminee" &&
      (v.type === "depannage" || v.type === "revisite"),
  );
  if (recent) return { regle: "90_jours", nombre: 0, motif: `Dépannage terminé le ${recent.date} sur cette machine, moins de 90 jours avant` };
  return null;
}

/** True when the fault comes back (see `recurrenceOf`). */
export function isRecurrent(machineId: string | null, date: string): boolean {
  return recurrenceOf(machineId, date) !== null;
}

export function chooseTechnician(input: TechInput): { choice: TechChoice | null; raison: string | null } {
  const active = getTechnicians().filter(
    (t) => t.actif && DISPATCH.has(t.poste) && (t.dateSortie === null || t.dateSortie > input.date),
  );
  const presentOnSite = active.filter((t) => t.site === input.site && isWorking(t.matricule, input.date));
  if (presentOnSite.length === 0) return { choice: null, raison: `Personne de présent à ${input.site} ce jour-là.` };

  const planned = getPlannedVisits(input.date);
  const bookedAt = (slot: string) => new Set(planned.filter((p) => p.creneau === slot && p.technicien).map((p) => p.technicien));
  const free = input.creneau ? presentOnSite.filter((t) => !bookedAt(input.creneau as string).has(t.matricule)) : presentOnSite;
  if (free.length === 0) {
    const others = SLOTS.filter((s) => s !== input.creneau && presentOnSite.some((t) => !bookedAt(s).has(t.matricule)));
    const raison =
      `Personne de libre à ${input.site} sur ce créneau.` +
      (others.length > 0 ? ` Créneaux libres ce jour-là : ${others.join(", ")}.` : " Aucun autre créneau libre ce jour-là.");
    return { choice: null, raison };
  }

  const load = new Map<string, number>();
  for (const p of planned) if (p.technicien) load.set(p.technicien, (load.get(p.technicien) ?? 0) + 1);

  // Parts on board, weighted by how probable each part is.
  const onBoard = new Map<string, number[]>();
  input.parts.forEach((p, rank) => {
    for (const c of getPartLocations(p.ref).camions) {
      const a = onBoard.get(c.matricule);
      if (a) a.push(rank);
      else onBoard.set(c.matricule, [rank]);
    }
  });
  const weight = (ranks: number[]) => ranks.reduce((s, r) => s + input.parts[r].score, 0);

  const ranked = free
    .map((t) => ({ t, ranks: onBoard.get(t.matricule) ?? [] }))
    .sort(
      (a, b) =>
        weight(b.ranks) - weight(a.ranks) ||
        (input.recurrent ? levelOf(b.t) - levelOf(a.t) : 0) ||
        (load.get(a.t.matricule) ?? 0) - (load.get(b.t.matricule) ?? 0) ||
        a.t.matricule.localeCompare(b.t.matricule),
    );
  const best = ranked[0];

  const raisons: string[] = ["Même site que le client", "Présent ce jour"];
  if (input.creneau) raisons.push("Libre sur le créneau");
  if (best.ranks.length > 0) raisons.push(`A en camion : ${best.ranks.map((r) => input.parts[r].libelle).join(", ")}`);
  if (input.recurrent && levelOf(best.t) === 2) raisons.push(`Panne qui revient : niveau ${best.t.niveau}`);
  return { choice: { matricule: best.t.matricule, prenom: best.t.prenom, raisons }, raison: null };
}

function levelOf(t: Technician): number {
  return (t.niveau && LEVEL[t.niveau]) || 0;
}
