// The one data shape shared by every PROME space (DESIGN.md, part 4),
// plus the fields the audit asked for: id, time, a source on every proof,
// the real steps PROME took, and what it keeps after the human decides.

import { jourFr } from "./depuis-api";

export type Espace ="service_client" | "technicien" | "logistique" | "direction";

export type StatutDecision = "en_attente" | "acceptee" | "modifiee" | "refusee";

export type SourceId = "appels" | "historique" | "stock" | "contrats";

/**
 * One real step of PROME's work, in the format the engine announced for `etapes[]`:
 * `{ source, detail, lignes, dureeMs }`, measured during the request.
 * Unknown counts and durations stay `null`.
 */
export type Etape = {
  source: SourceId;
  detail: string;
  lignes: number | null;
  dureeMs: number | null;
};

export type Preuve = {
  texte: string;
  valeur?: string;
  /** Dataset file, visit number, or "mesuré par l'app". Shown on hover or click. */
  source: string;
};

export type Decision = {
  id: string;
  salle: string;
  espace: Espace;
  /** ISO date and time, or `null` when the decision is an example. */
  horodatage: string | null;
  contexte: Array<{ label: string; docId: string }>;
  detection: string;
  /** Repeated critical failure: vermilion left border on the detection. */
  critique?: boolean;
  preuves: Preuve[];
  recommandation: string;
  gain?: string;
  /** What the big figure counts, in a few words. */
  gain_detail?: string;
  gain_type?: "mesure" | "estime";
  gain_source?: string;
  suivi: string;
  statut: StatutDecision;
  raison_du_refus?: string;
  regle_source?: string;
  effet_mesure?: string;
  etapes?: Etape[];
  /** The line "Ce que PROME retient", shown once the human has decided. */
  retient?: string;
  /** The same line after a change or a refusal, when the default one would promise too much. */
  retient_correction?: string;
  moteur?: "mac" | "cloud";
};

export const LIBELLE_ESPACE: Record<Espace, string> = {
  service_client: "Customer service and scheduling",
  technicien: "Technician",
  logistique: "Logistics",
  direction: "Management",
};

export const LIBELLE_STATUT: Record<StatutDecision, string> = {
  en_attente: "Pending",
  acceptee: "Accepted",
  modifiee: "Edited",
  refusee: "Declined",
};

export const LIBELLE_SOURCE: Record<SourceId, string> = {
  appels: "Calls",
  historique: "Machine history",
  stock: "Van stock",
  contrats: "Contracts",
};

/** What PROME keeps when the decision gives no line of its own. */
export function retientParDefaut(statut: StatutDecision, raison?: string): string {
  switch (statut) {
    case "acceptee":
      return "Decision made on this screen. The effect is checked on the follow-up date.";
    case "modifiee":
      return raison
        ? `Change requested: "${raison}". It stays on this screen, nothing has been sent yet.`
        : "Change requested. It stays on this screen, nothing has been sent yet.";
    case "refusee":
      return raison
        ? `Declined: "${raison}". The reason stays on this screen, nothing has been sent yet.`
        : "Declined.";
    default:
      return "";
  }
}

/** "19 Dec 2026 at 14:02" from an ISO string, without depending on the device locale. */
export function formatHorodatage(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (!m) return iso;
  return `${jourFr(iso)} at ${m[4]}:${m[5]}`;
}
