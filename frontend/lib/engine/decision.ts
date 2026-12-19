// The president's decision: which parts to add to the vans of Paris, and what it avoids.
// Plain counting, no AI model, nothing written by hand: everything is recomputed from the dataset.
//
// Method
// - Scope: Île-de-France (site Gennevilliers), finished breakdowns, active technicians.
// - A "need" is a breakdown that ended with result piece_a_commander and cites a part in its report.
// - Learn on year 1 (2024-12-01 to 2025-11-30), measure on year 2 (2025-12-01 to 2026-11-30).
//   Nothing from year 2 is read to choose the list.
// - One list per trade (frigoriste, cuisine), ranked by frequency divided by purchase price,
//   without the parts already in the kit, under the budget.
// - A van and part pair has two lines in stock_vehicules.csv in 12 cases, the second with a
//   target of 0. The target of a pair is the largest of its lines.
import { getAllVisits, getPart, getTechnicians, getVanStockLines } from "../data/index.ts";
import type { Technician, Visit } from "../data/index.ts";
import type { DecisionDirectionResponse, EffetDecision, PieceDecision } from "../api/types.ts";

export const BUDGET_HT = 10000;
export const LEARN = { debut: "2024-12-01", fin: "2025-11-30" };
export const MEASURE = { debut: "2025-12-01", fin: "2026-11-30" };
const SITE = "Gennevilliers";

export type Trade = "frigoriste" | "cuisine";

export interface DecisionInput {
  visits: Visit[];
  technicians: Technician[];
  /** Raw lines of stock_vehicules.csv. */
  vanLines: { matricule: string; ref: string; quantite: number; cible: number | null }[];
  /** Purchase price excluding tax and label of a part reference. */
  part: (ref: string) => { libelle: string; prixAchatHt: number | null } | undefined;
  budgetHt?: number;
}

export interface ChosenPart {
  ref: string;
  libelle: string;
  metier: Trade;
  prixAchatHt: number;
  vans: string[];
  coutHt: number;
  demandesAn1: number;
  retoursEvites: number;
}

export interface DecisionResult {
  budgetHt: number;
  coutHt: number;
  /** Van and part pairs bought. */
  nbCouples: number;
  nbCamions: number;
  chosen: ChosenPart[];
  /** Returns avoided in year 2 if each part is replaced at once. */
  ideal: number;
  /** Share of kit parts really on board when asked, measured on year 2. */
  tauxPresence: number;
  kitPresent: { servies: number; demandes: number };
  demandePresente: { servies: number; demandes: number };
  avecRuptures: number;
  /** Lower end of the 95 % margin on `avecRuptures`, rounded down to 50. */
  prudent: number;
  achatRemplacementsHt: number;
}

const round2 = (n: number): number => Math.round(n * 100) / 100;
const inRange = (d: string | null, r: { debut: string; fin: string }): boolean =>
  d !== null && d >= r.debut && d <= r.fin;
const key = (mat: string, ref: string): string => `${mat}|${ref}`;

/** Pure: same input, same output. Never reads the clock or the disk. */
export function decide(input: DecisionInput): DecisionResult {
  const budget = input.budgetHt ?? BUDGET_HT;
  const trade = new Map<string, Trade>();
  const active: Record<Trade, string[]> = { frigoriste: [], cuisine: [] };
  for (const t of input.technicians) {
    if (!t.poste.startsWith("Technicien") || t.site !== SITE) continue;
    const m: Trade = t.poste.includes("frigo") ? "frigoriste" : "cuisine";
    trade.set(t.matricule, m);
    if (t.dateSortie === null) active[m].push(t.matricule);
  }
  const activeSet = new Set([...active.frigoriste, ...active.cuisine]);

  // Kit target of a pair: the largest of its lines.
  const target = new Set<string>();
  for (const l of input.vanLines) if ((l.cible ?? 0) > 0) target.add(key(l.matricule, l.ref));

  const breakdowns = input.visits.filter(
    (v) => v.type === "depannage" && v.statut === "terminee" && v.technicien !== null && v.piecesCitees.length > 0,
  );
  const needs = breakdowns.filter((v) => v.resultat === "piece_a_commander");

  // ---- learn on year 1 ----
  const demand = new Map<string, number>();
  for (const v of needs) {
    const m = trade.get(v.technicien as string);
    if (!m || !inRange(v.date, LEARN)) continue;
    const k = `${m}|${v.piecesCitees[0]}`;
    demand.set(k, (demand.get(k) ?? 0) + 1);
  }
  const options: { m: Trade; ref: string; n: number; vans: string[]; cout: number; prix: number }[] = [];
  for (const [k, n] of demand) {
    const [m, ref] = k.split("|") as [Trade, string];
    const prix = input.part(ref)?.prixAchatHt;
    if (prix == null || prix <= 0) continue;
    const vans = active[m].filter((t) => !target.has(key(t, ref)));
    if (vans.length > 0) options.push({ m, ref, n, vans, cout: prix * vans.length, prix });
  }
  options.sort((a, b) => b.n / b.cout - a.n / a.cout || (a.ref < b.ref ? -1 : a.ref > b.ref ? 1 : a.m < b.m ? -1 : 1));
  const bought: typeof options = [];
  let cost = 0;
  for (const o of options) {
    if (cost + o.cout < budget) {
      bought.push(o);
      cost += o.cout;
    }
  }
  const pairs = new Set<string>();
  for (const o of bought) for (const t of o.vans) pairs.add(key(t, o.ref));

  // ---- measure on year 2 ----
  const saved = new Map<string, number>();
  let ideal = 0;
  let replacement = 0;
  for (const v of needs) {
    const t = v.technicien as string;
    if (!activeSet.has(t) || !inRange(v.date, MEASURE)) continue;
    const ref = v.piecesCitees[0];
    if (!pairs.has(key(t, ref))) continue;
    ideal++;
    replacement += input.part(ref)?.prixAchatHt ?? 0;
    const k = `${trade.get(t)}|${ref}`;
    saved.set(k, (saved.get(k) ?? 0) + 1);
  }
  let kitAsked = 0;
  let kitServed = 0;
  let askedAll = 0;
  let servedAll = 0;
  for (const v of breakdowns) {
    const t = v.technicien as string;
    if (!activeSet.has(t) || !inRange(v.date, MEASURE)) continue;
    askedAll++;
    const served = v.resultat === "resolu";
    if (served) servedAll++;
    if (target.has(key(t, v.piecesCitees[0]))) {
      kitAsked++;
      if (served) kitServed++;
    }
  }
  const taux = kitAsked > 0 ? kitServed / kitAsked : 0;
  const avecRuptures = Math.round(ideal * taux);
  const margin = 1.96 * Math.sqrt(avecRuptures);
  const prudent = Math.max(0, Math.floor((avecRuptures - margin) / 50) * 50);

  const chosen: ChosenPart[] = bought.map((o) => ({
    ref: o.ref,
    libelle: input.part(o.ref)?.libelle ?? o.ref,
    metier: o.m,
    prixAchatHt: o.prix,
    vans: o.vans,
    coutHt: round2(o.cout),
    demandesAn1: o.n,
    retoursEvites: saved.get(`${o.m}|${o.ref}`) ?? 0,
  }));
  return {
    budgetHt: budget,
    coutHt: round2(cost),
    nbCouples: pairs.size,
    nbCamions: activeSet.size,
    chosen,
    ideal,
    tauxPresence: taux,
    kitPresent: { servies: kitServed, demandes: kitAsked },
    demandePresente: { servies: servedAll, demandes: askedAll },
    avecRuptures,
    prudent,
    achatRemplacementsHt: Math.round(replacement),
  };
}

// ---------- explanation ----------

const eur = (n: number): string => `${Math.round(n).toLocaleString("fr-FR").replace(/\u202f/g, " ")} €`;
const pct = (x: number): string => `${Math.round(x * 100)} %`;

export function explain(r: DecisionResult): { ideal: EffetDecision; avecRuptures: EffetDecision; prudent: EffetDecision } {
  return {
    ideal: {
      retours: r.ideal,
      phrase: `Sur l'année du 01.12.2025 au 30.11.2026, ${r.ideal} dépannages ont fini en « pièce à commander » alors que la pièce de la liste manquait dans le camion. Si chaque pièce est remplacée aussitôt, ces ${r.ideal} retours disparaissent.`,
    },
    avecRuptures: {
      retours: r.avecRuptures,
      phrase: `Un camion n'a pas toujours la pièce de son kit : mesuré sur la même année, elle était à bord ${r.kitPresent.servies} fois sur ${r.kitPresent.demandes} (${pct(r.tauxPresence)}). ${r.ideal} fois ${pct(r.tauxPresence)} donne ${r.avecRuptures} retours évités.`,
    },
    prudent: {
      retours: r.prudent,
      phrase: `Le nombre varie d'une année à l'autre. Avec une marge statistique de 95 %, le bas de la fourchette est ${Math.round(r.avecRuptures - 1.96 * Math.sqrt(r.avecRuptures))}. On l'arrondit vers le bas à la cinquantaine : environ ${r.prudent} retours évités par an. C'est le chiffre montré.`,
    },
  };
}

export const LIMITES: string[] = [
  "Simulation sur le passé : les pièces sont choisies sur l'année 1 et mesurées sur l'année 2. Rien de l'année 2 ne sert au choix.",
  "Un retour évité est un dépannage de l'année 2 qui s'est fini en « pièce à commander » pour une pièce de la liste, dans le camion d'un technicien qui l'aurait reçue. On ne prouve pas que la visite suivante n'aurait pas eu lieu pour une autre raison.",
  "Paris seulement (site de Gennevilliers), techniciens encore en poste. Lyon n'est pas calculé.",
  "Le taux de présence en camion est mesuré sur l'année 2 pour les pièces déjà prévues aux kits. Il suppose que les pièces ajoutées se comportent comme elles.",
  "Il faut aussi remplacer les pièces utilisées : environ le même montant d'achat dans l'année.",
  "Le temps gagné ne devient de l'argent que s'il sert à faire plus de visites.",
  "Une même liste vaut pour tous les techniciens d'un métier : on ne prétend pas donner la bonne pièce à chaque technicien.",
];

export function pieceList(r: DecisionResult): PieceDecision[] {
  return r.chosen.map((c) => ({
    ref: c.ref,
    libelle: c.libelle,
    metier: c.metier,
    prixAchatHt: c.prixAchatHt,
    nbCamions: c.vans.length,
    coutHt: c.coutHt,
    demandesAn1: c.demandesAn1,
    retoursEvites: c.retoursEvites,
  }));
}

/** Reads the dataset and answers GET /api/decisions/direction. Computed once, then kept. */
let cached: DecisionDirectionResponse | null = null;

export function decisionDirection(): DecisionDirectionResponse {
  if (cached) return cached;
  const input: DecisionInput = {
    visits: getAllVisits(),
    technicians: getTechnicians(),
    vanLines: getVanStockLines(),
    part: (ref) => {
      const x = getPart(ref);
      return x ? { libelle: x.libelle, prixAchatHt: x.prixAchatHt } : undefined;
    },
  };
  const r = decide(input);
  const effets = explain(r);
  const rond = Math.round(r.coutHt / 500) * 500;
  const trial = 10;
  const others = r.nbCamions - trial;
  cached = {
    moteur: "cloud",
    carte: {
      salle: "Direction",
      espace: "direction",
      contexte: [
        { label: "Visites de Paris", docId: "interventions_idf.csv" },
        { label: "Stock des camions", docId: "stock_vehicules.csv" },
        { label: "Prix des pièces", docId: "catalogue_pieces.csv" },
      ],
      detection: `Quand la pièce manque dans le camion, le technicien repart la commander et revient. Pour ${r.demandePresente.demandes} pièces demandées sur l'année, seules ${pct(r.demandePresente.servies / Math.max(1, r.demandePresente.demandes))} étaient à bord.`,
      preuves: [
        { texte: "Pièces demandées vraiment à bord", valeur: `${r.demandePresente.servies} sur ${r.demandePresente.demandes}` },
        { texte: "Pièces prévues au kit vraiment à bord", valeur: `${r.kitPresent.servies} sur ${r.kitPresent.demandes}` },
        { texte: "Pièces à ajouter", valeur: `${r.nbCouples} dans ${r.nbCamions} camions` },
        { texte: "Remplacements dans l'année", valeur: `environ ${eur(r.achatRemplacementsHt)} d'achat` },
      ],
      recommandation: `Acheter environ ${eur(rond)} de pièces pour les camions de Paris, et éviter environ ${r.prudent} retours par an.`,
      gain: `Environ ${r.prudent} retours évités par an (idéal ${r.ideal}, avec les ruptures ${r.avecRuptures}). Simulation sur le passé.`,
      gain_type: "estime",
      suivi: `Essai sur ${trial} camions pendant 4 semaines, comparés aux ${others} autres : on compte les dépannages finis en « pièce à commander ».`,
      statut: "en_attente",
      regle_source: "Liste choisie sur l'année 1, effet mesuré sur l'année 2.",
    },
    effets,
    pieces: pieceList(r),
    budget: {
      plafondHt: r.budgetHt,
      coutHt: r.coutHt,
      nbCouples: r.nbCouples,
      nbPieces: new Set(r.chosen.map((c) => c.ref)).size,
      nbCamions: r.nbCamions,
    },
    mesures: {
      anneeApprentissage: LEARN,
      anneeMesure: MEASURE,
      kitPresent: { ...r.kitPresent, taux: round2(r.tauxPresence) },
      demandePresente: {
        ...r.demandePresente,
        taux: round2(r.demandePresente.servies / Math.max(1, r.demandePresente.demandes)),
      },
      achatRemplacementsHt: r.achatRemplacementsHt,
    },
    limites: LIMITES,
  };
  return cached;
}
