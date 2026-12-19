// The one data shape shared by every PROME space (DESIGN.md, part 4),
// plus the fields the audit asked for: id, time, a source on every proof,
// the real steps PROME took, and what it keeps after the human decides.

export type Espace = "service_client" | "technicien" | "logistique" | "direction";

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
  service_client: "Service client et planning",
  technicien: "Technicien",
  logistique: "Logistique",
  direction: "Direction",
};

export const LIBELLE_STATUT: Record<StatutDecision, string> = {
  en_attente: "En attente",
  acceptee: "Acceptée",
  modifiee: "Modifiée",
  refusee: "Refusée",
};

export const LIBELLE_SOURCE: Record<SourceId, string> = {
  appels: "Appels",
  historique: "Historique machine",
  stock: "Stock camion",
  contrats: "Contrats",
};

/** What PROME keeps when the decision gives no line of its own. */
export function retientParDefaut(statut: StatutDecision, raison?: string): string {
  switch (statut) {
    case "acceptee":
      return "Décision prise sur cet écran. L'effet se vérifie à la date du suivi.";
    case "modifiee":
      return raison
        ? `Changement demandé : « ${raison} ». Il reste sur cet écran, rien n'est encore parti.`
        : "Changement demandé. Il reste sur cet écran, rien n'est encore parti.";
    case "refusee":
      return raison
        ? `Refusé : « ${raison} ». La raison reste sur cet écran, rien n'est encore parti.`
        : "Refusé.";
    default:
      return "";
  }
}

/** "19/12/2026 à 14:02" from an ISO string, without depending on the device locale. */
export function formatHorodatage(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (!m) return iso;
  return `${m[3]}/${m[2]}/${m[1]} à ${m[4]}:${m[5]}`;
}
