// Several technician options for one visit, the planner decides.
// Every option respects the same filters as `chooseTechnician`: same site, present that day, free on the slot.
// Types, in this order: piece_a_bord, habitude, niveau. One person winning several gets one card.
// `charge` is only used for the advised person when nobody has a probable part on board and they win nothing else.
// Habit is a fact, never a promise: our tests show the first visit is not better done by someone who knows the
// machine. No rate, no score and no word of success is written anywhere here.
import { getPartLocations, getPlannedVisits, getTechnicians, getVisitsOfMachine, isWorking } from "../data/index.ts";
import type { Site, Technician } from "../data/index.ts";
import type { OptionTechnicien } from "../api/types.ts";
import { allMachines } from "./parts.ts";

export interface OptionsInput {
  site: Site;
  /** "YYYY-MM-DD". Visits of this day or later are never read. */
  date: string;
  creneau?: string | null;
  machineId: string;
  machineType: string;
  parts: { ref: string; libelle: string; score: number }[];
  /** Matricule of the advised technician (`technicien` of the response). */
  conseille: string;
  /** Reasons already given for the advised technician. */
  raisonsConseille: string[];
}

const DISPATCH = new Set(["Technicien frigoriste", "Technicien cuisine professionnelle"]);
const ORDER = ["piece_a_bord", "habitude", "niveau", "charge"] as const;
const day = (iso: string) => Date.parse(iso + "T00:00:00Z") / 86400000;

// Finished breakdowns by machine type: [day number, matricule].
let breakdowns: Map<string, [number, string][]> | null = null;
function breakdownsByType(): Map<string, [number, string][]> {
  if (breakdowns) return breakdowns;
  const m = new Map<string, [number, string][]>();
  for (const mach of allMachines()) {
    if (!mach.type) continue;
    for (const v of getVisitsOfMachine(mach.id)) {
      if (v.type !== "depannage" || v.statut !== "terminee" || !v.technicien || !v.date) continue;
      const a = m.get(mach.type) ?? [];
      a.push([day(v.date), v.technicien]);
      m.set(mach.type, a);
    }
  }
  breakdowns = m;
  return m;
}

/** Finished breakdowns on machines of this type in the 12 months before `date`, per technician. */
export function breakdownsLast12Months(type: string, date: string): Map<string, number> {
  const end = day(date);
  const out = new Map<string, number>();
  for (const [d, who] of breakdownsByType().get(type) ?? []) {
    if (d < end && d >= end - 365) out.set(who, (out.get(who) ?? 0) + 1);
  }
  return out;
}

/** Technicians who passed the filters. Same rules as `chooseTechnician`. */
function eligible(input: OptionsInput): Technician[] {
  const bookedAt = new Set(
    input.creneau
      ? getPlannedVisits(input.date).filter((p) => p.creneau === input.creneau && p.technicien).map((p) => p.technicien)
      : [],
  );
  return getTechnicians().filter(
    (t) =>
      t.actif &&
      DISPATCH.has(t.poste) &&
      (t.dateSortie === null || t.dateSortie > input.date) &&
      t.site === input.site &&
      isWorking(t.matricule, input.date) &&
      !bookedAt.has(t.matricule),
  );
}

interface Won {
  type: (typeof ORDER)[number];
  raisons: string[];
}

export function buildOptions(input: OptionsInput): OptionTechnicien[] {
  const people = eligible(input);
  const byId = new Map(people.map((t) => [t.matricule, t]));
  if (!byId.has(input.conseille)) return [];

  const planned = getPlannedVisits(input.date);
  const load = new Map<string, number>();
  for (const p of planned) if (p.technicien) load.set(p.technicien, (load.get(p.technicien) ?? 0) + 1);
  const loadOf = (m: string) => load.get(m) ?? 0;
  const plural = (n: number, w: string) => `${n} ${w}${n > 1 ? "s" : ""}`;

  // Parts on board, weighted by the probability of each part.
  const board = new Map<string, number[]>();
  input.parts.forEach((p, rank) => {
    for (const c of getPartLocations(p.ref).camions) {
      if (!byId.has(c.matricule)) continue;
      board.set(c.matricule, [...(board.get(c.matricule) ?? []), rank]);
    }
  });
  const weight = (m: string) => (board.get(m) ?? []).reduce((s, r) => s + input.parts[r].score, 0);
  const boardText = (m: string) => `Pièce probable à bord : ${(board.get(m) ?? []).map((r) => input.parts[r].libelle).join(", ")}`;
  const loadText = (m: string) =>
    loadOf(m) === 0
      ? "Aucune visite planifiée ce jour-là"
      : `${plural(loadOf(m), "visite")} planifiée${loadOf(m) > 1 ? "s" : ""} ce jour-là`;

  // A finished visit can still say « Client absent au 2e passage, rien fait » : that person saw nothing.
  const visitors = new Set(
    getVisitsOfMachine(input.machineId)
      .filter(
        (v) =>
          v.statut === "terminee" &&
          v.date !== null &&
          v.date < input.date &&
          !/client absent/i.test(v.compteRendu ?? ""),
      )
      .map((v) => v.technicien),
  );
  const knownMachine = (m: string) => visitors.has(m);

  // Ties only: someone who already came has a fact to bring. It is not a ranking rule, see the note above.
  const byBoardThenLoad = (a: Technician, b: Technician) =>
    weight(b.matricule) - weight(a.matricule) ||
    loadOf(a.matricule) - loadOf(b.matricule) ||
    Number(knownMachine(b.matricule)) - Number(knownMachine(a.matricule)) ||
    a.matricule.localeCompare(b.matricule);

  const won = new Map<string, Won[]>();
  const add = (m: string, w: Won) => won.set(m, [...(won.get(m) ?? []), w]);

  // 1. Part on board: the advised person, when someone has a probable part.
  if (weight(input.conseille) > 0) add(input.conseille, { type: "piece_a_bord", raisons: [boardText(input.conseille)] });

  // 2. Habit: most finished breakdowns on this type of machine in the last 12 months.
  const counts = breakdownsLast12Months(input.machineType, input.date);
  const habit = people
    .filter((t) => (counts.get(t.matricule) ?? 0) > 0)
    .sort((a, b) => (counts.get(b.matricule) ?? 0) - (counts.get(a.matricule) ?? 0) || byBoardThenLoad(a, b))[0];
  if (habit) {
    const n = counts.get(habit.matricule) as number;
    const raisons = [`${n} dépannage${n > 1 ? "s terminés" : " terminé"} sur ce type de machine (${input.machineType}) en 12 mois`];
    if (knownMachine(habit.matricule)) raisons.push("A déjà fait une visite sur cette machine");
    if (weight(habit.matricule) > 0) raisons.push(boardText(habit.matricule));
    add(habit.matricule, { type: "habitude", raisons });
  }

  // 3. Level: a senior. Among several, the one with a probable part on board, then the least loaded.
  const senior = people.filter((t) => t.niveau === "senior").sort(byBoardThenLoad)[0];
  if (senior) {
    const raisons = ["Niveau senior"];
    if (weight(senior.matricule) > 0) raisons.push(boardText(senior.matricule));
    else raisons.push(loadText(senior.matricule));
    if (knownMachine(senior.matricule)) raisons.push("A déjà fait une visite sur cette machine");
    add(senior.matricule, { type: "niveau", raisons });
  }

  // The advised person always has a card, with the reason why they are advised.
  if (!won.has(input.conseille)) {
    const t = byId.get(input.conseille) as Technician;
    const raisons = ["Personne n'a de pièce probable à bord", ...input.raisonsConseille.filter((r) => r.startsWith("Panne qui revient"))];
    raisons.push(loadText(t.matricule));
    add(input.conseille, { type: "charge", raisons });
  }

  const common = ["Même site que le client", "Présent ce jour", ...(input.creneau ? ["Libre sur le créneau"] : [])];
  const cards: OptionTechnicien[] = [];
  for (const [m, list] of won) {
    list.sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type));
    const t = byId.get(m) as Technician;
    const raisons: string[] = [];
    for (const w of list) for (const r of w.raisons) if (!raisons.includes(r)) raisons.push(r);
    cards.push({
      type: list[0].type,
      conseille: m === input.conseille,
      techniciens: [{ matricule: t.matricule, prenom: t.prenom }],
      raisons: [...raisons, common.join(", ")],
      limite: null,
    });
  }
  cards.sort(
    (a, b) => Number(b.conseille) - Number(a.conseille) || ORDER.indexOf(a.type) - ORDER.indexOf(b.type),
  );
  return cards.slice(0, 3);
}
