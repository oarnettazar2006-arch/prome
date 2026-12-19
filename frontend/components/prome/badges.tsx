import type { StatutLecon } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import {
  LIBELLE_ESPACE,
  LIBELLE_STATUT,
  type Espace,
  type StatutDecision,
} from "./decision";

const base =
  "inline-flex min-h-7 items-center rounded-full px-3 text-[13px] leading-none font-medium whitespace-nowrap";

export function BadgeEspace({ espace }: { espace: Espace }) {
  return (
    <span className={cn(base, "border border-trait text-texte")}>
      {LIBELLE_ESPACE[espace]}
    </span>
  );
}

const STATUT: Record<StatutDecision, string> = {
  en_attente: "border border-steel text-secondaire",
  acceptee: "bg-keep-fort text-white",
  modifiee: "border border-edit text-edit-texte",
  refusee: "bg-reject text-white",
};

export function BadgeStatut({ statut }: { statut: StatutDecision }) {
  return <span className={cn(base, STATUT[statut])}>{LIBELLE_STATUT[statut]}</span>;
}

const VERDICT: Record<StatutLecon, { libelle: string; style: string }> = {
  gardee: { libelle: "KEPT", style: "bg-keep-fort text-white" },
  rejetee: { libelle: "REJECTED", style: "bg-reject text-white" },
  pas_assez_de_cas: { libelle: "NOT ENOUGH CASES", style: "border border-steel text-texte" },
  regle_humaine: { libelle: "HUMAN RULE", style: "border border-steel text-texte" },
};

/**
 * Night log verdict. Kept and rejected are filled, so they read on the dark theme
 * (white on colour, 5:1 or more). No verdict from the data yet: outlined.
 */
export function BadgeVerdict({ verdict }: { verdict: StatutLecon }) {
  return (
    <span
      className={cn(
        "inline-flex min-h-7 items-center rounded-md px-2.5 font-mono text-[13px] leading-none font-medium tracking-wide",
        VERDICT[verdict].style,
      )}
    >
      {VERDICT[verdict].libelle}
    </span>
  );
}

/** Measured gains are filled, estimated gains are outlined (DESIGN.md, rule 3). */
export function PastilleGain({ type }: { type: "mesure" | "estime" }) {
  return type === "mesure" ? (
    <span className={cn(base, "bg-keep-fort text-white")}>Measured</span>
  ) : (
    <span className={cn(base, "border border-steel text-texte")}>Estimated</span>
  );
}

export function BadgeMoteur({ moteur }: { moteur: "mac" | "cloud" }) {
  return (
    <span className={cn(base, "border border-trait font-mono text-secondaire")}>
      {moteur === "mac" ? "Mac" : "Cloud"}
    </span>
  );
}
