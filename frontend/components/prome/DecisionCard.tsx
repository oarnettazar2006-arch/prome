"use client";

import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowRight, ChevronDown, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";
import { Chiffre } from "./Chiffre";
import { Embleme } from "./Embleme";
import {
  LIBELLE_ESPACE,
  LIBELLE_SOURCE,
  LIBELLE_STATUT,
  formatHorodatage,
  retientParDefaut,
  type Decision,
  type StatutDecision,
} from "./decision";
import { notifier } from "./notifs";

type Props = {
  decision: Decision;
  /** Called when the human accepts, edits or refuses. Nothing leaves without this click. */
  onDecide?: (statut: StatutDecision, raison?: string) => void;
  /** 56 px targets, for gloved hands on the technician space. */
  tactile?: boolean;
  /** Other ways to act on the same decision, just above the buttons. The card follows what is picked there. */
  choix?: ReactNode;
  /** Smaller headline and tighter spacing, so the call screen holds on one screen. */
  compact?: boolean;
  className?: string;
};

const TON: Record<StatutDecision, { mot: string; onglet: string }> = {
  en_attente: { mot: "text-vermilion-texte", onglet: "border-vermilion" },
  acceptee: { mot: "text-keep-texte", onglet: "border-keep" },
  modifiee: { mot: "text-edit-texte", onglet: "border-edit" },
  refusee: { mot: "text-reject-texte", onglet: "border-reject" },
};

/** A short buzz on phones that have one. Silent everywhere else. */
function vibrer(ms: number) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(ms);
}

/** The first sentence is the headline, the rest follows in plain text. */
function couper(texte: string): [string, string] {
  const m = texte.match(/^([^]+?[.!?])\s+([^]+)$/);
  return m ? [m[1], m[2]] : [texte, ""];
}

/**
 * The master component: one decision. The sentence first, what PROME read on the
 * side, four actions that do not look alike. Proof, follow-up and rule wait behind "Détail".
 */
export function DecisionCard({
  decision,
  onDecide,
  tactile = false,
  choix,
  compact = false,
  className,
}: Props) {
  const [statut, setStatut] = useState<StatutDecision>(decision.statut);
  const [formulaire, setFormulaire] = useState<null | "modifier" | "refuser">(null);
  const [raison, setRaison] = useState(decision.raison_du_refus ?? "");
  const [erreur, setErreur] = useState(false);
  const [docOuvert, setDocOuvert] = useState<string | null>(null);
  const [detail, setDetail] = useState(false);
  const champId = useId();
  const erreurId = useId();
  const detailId = useId();

  const hauteur = tactile ? "min-h-14" : compact ? "min-h-12" : "min-h-[52px]";
  const appui = "transition-transform duration-150 active:scale-[0.97]";

  function ligneRetenue(s: StatutDecision, motif?: string): string {
    const propre = s === "acceptee" ? decision.retient : decision.retient_correction;
    return propre ?? retientParDefaut(s, motif);
  }

  function decider(suivant: StatutDecision, motif?: string) {
    vibrer(suivant === "acceptee" ? 12 : 8);
    setStatut(suivant);
    setFormulaire(null);
    setErreur(false);
    onDecide?.(suivant, motif);
    // The bell says what follows the decision, in the same words as the card.
    // It never says PROME saved it: nothing is sent from this card (see retientParDefaut).
    notifier({
      id: `${decision.id}-${suivant}-${motif ?? ""}`,
      ton: suivant === "acceptee" ? "retenu" : "a_tester",
      titre:
        suivant === "acceptee"
          ? "Décision prise"
          : suivant === "refusee"
            ? "Refus noté sur cet écran"
            : "Correction notée sur cet écran",
      texte: ligneRetenue(suivant, motif),
    });
  }

  function confirmer() {
    const motif = raison.trim();
    if (!motif) {
      setErreur(true);
      return;
    }
    decider(formulaire === "refuser" ? "refusee" : "modifiee", motif);
  }

  function rouvrir() {
    onDecide?.("en_attente");
    setStatut("en_attente");
    setRaison("");
    setFormulaire(null);
    setErreur(false);
  }

  const retient = ligneRetenue(statut, raison.trim());

  const [phrase, suite] = couper(decision.recommandation);
  // The headline fills its column: short sentences are set larger than long ones.
  const taille = compact
    ? phrase.length <= 60
      ? "clamp(26px, 6cqi, 40px)"
      : phrase.length <= 110
        ? "clamp(24px, 5cqi, 34px)"
        : "clamp(22px, 4.2cqi, 28px)"
    : phrase.length <= 60
      ? "clamp(30px, 9cqi, 60px)"
      : phrase.length <= 110
        ? "clamp(28px, 7.4cqi, 50px)"
        : "clamp(26px, 6cqi, 40px)";
  const etapes = decision.etapes ?? [];

  return (
    <article
      aria-label={`Décision : ${decision.detection}`}
      className={cn("entre flex flex-col text-texte", compact ? "gap-4" : "gap-7", className)}
    >
      {/* Two levels: who speaks and what state the decision is in, large; for whom, small. */}
      <header className="flex items-center gap-3.5">
        <Embleme
          className={cn("carte-embleme shrink-0", compact ? "text-[40px]" : "text-[44px]")}
        />
        <div className="flex min-w-0 flex-col gap-1">
          <p
            key={statut}
            className={cn("titre monte", compact ? "text-[21px]" : "text-[24px]", TON[statut].mot)}
          >
            {statut === "en_attente" ? "PROME propose" : LIBELLE_STATUT[statut]}
          </p>
          <p className="text-[13px] leading-none text-secondaire">
            {LIBELLE_ESPACE[decision.espace]}
            {decision.moteur ? ` · ${decision.moteur === "mac" ? "Mac" : "Cloud"}` : ""}
          </p>
        </div>
        {decision.horodatage ? (
          <time
            dateTime={decision.horodatage}
            className="etiquette ml-auto self-start text-secondaire"
          >
            {formatHorodatage(decision.horodatage)}
          </time>
        ) : null}
      </header>

      <div
        className={cn(
          "grid gap-x-10 gap-y-8",
          etapes.length > 0 && "xl:grid-cols-[minmax(0,1fr)_minmax(0,15rem)]",
        )}
      >
        <div className={cn("@container flex min-w-0 flex-col", compact ? "gap-3" : "gap-5")}>
          <div className="flex flex-col gap-1">
            <ul className="flex flex-wrap gap-x-5">
              {decision.contexte.map((c) => {
                const ouvert = docOuvert === c.docId;
                return (
                  <li key={`${c.label}-${c.docId}`}>
                    <button
                      type="button"
                      title={`Document : ${c.docId}`}
                      aria-expanded={ouvert}
                      onClick={() => setDocOuvert(ouvert ? null : c.docId)}
                      className={cn(
                        "etiquette inline-flex min-h-11 items-center underline decoration-dotted decoration-1 underline-offset-4",
                        ouvert ? "text-texte" : "text-secondaire",
                      )}
                    >
                      {c.label}
                    </button>
                  </li>
                );
              })}
            </ul>
            {docOuvert ? (
              <p className="font-mono text-[13px] text-secondaire">Document : {docOuvert}</p>
            ) : null}
          </div>

          <p
            className={cn(
              "texte max-w-[60ch]",
              decision.critique
                ? "border-l-[3px] border-vermilion pl-4 font-medium"
                : "text-secondaire",
            )}
          >
            {decision.detection}
          </p>

          <h2 className="titre monte max-w-[17em]" style={{ fontSize: taille }}>
            {phrase}
          </h2>
          {suite ? (
            <p className="texte entre max-w-[60ch]" style={{ "--i": 2 } as CSSProperties}>
              {suite}
            </p>
          ) : null}

          {decision.gain ? (
            <div className="entre flex flex-col" style={{ "--i": 3 } as CSSProperties}>
              <div className="flex flex-wrap items-baseline gap-x-3">
                <Chiffre
                  cle
                  valeur={decision.gain}
                  source={decision.gain_source ?? "source non renseignée"}
                  className="no-underline"
                />
                {decision.gain_type ? (
                  <span className="etiquette text-texte">
                    {decision.gain_type === "mesure" ? "Mesuré" : "Estimé"}
                  </span>
                ) : null}
              </div>
              {decision.gain_detail ? (
                <p className="max-w-[60ch] text-[16px] leading-normal text-secondaire">
                  {decision.gain_detail}
                </p>
              ) : null}
            </div>
          ) : null}

          {choix}

          {statut === "en_attente" && formulaire === null ? (
            <div className="entre flex flex-col gap-2 pt-1" style={{ "--i": 4 } as CSSProperties}>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-3">
                <button
                  type="button"
                  onClick={() => decider("acceptee")}
                  className={cn(
                    "inline-flex min-w-48 items-center justify-between gap-8 rounded-xl bg-keep-fort pr-4 pl-5 text-[17px] font-semibold text-white",
                    hauteur,
                    appui,
                  )}
                >
                  Accepter
                  <ArrowRight aria-hidden className="size-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setFormulaire("modifier")}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-xl border-[1.5px] border-texte pr-5 pl-4 text-[17px] font-semibold",
                    hauteur,
                    appui,
                  )}
                >
                  <Pencil aria-hidden className="size-4" />
                  Modifier
                </button>
                <button
                  type="button"
                  onClick={() => setFormulaire("refuser")}
                  className={cn(
                    "inline-flex items-center px-3 text-[17px] font-semibold text-secondaire underline decoration-1 underline-offset-[6px]",
                    hauteur,
                  )}
                >
                  Refuser
                </button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-6">
                <p className="text-[14px] text-secondaire">Rien ne part sans ton clic.</p>
                <button
                  type="button"
                  aria-expanded={detail}
                  aria-controls={detailId}
                  onClick={() => setDetail((d) => !d)}
                  className="etiquette inline-flex min-h-11 items-center gap-2 text-secondaire"
                >
                  Détail
                  <ChevronDown
                    aria-hidden
                    className={cn("size-4 transition-transform duration-300", detail && "rotate-180")}
                  />
                </button>
              </div>
            </div>
          ) : null}

          {statut === "en_attente" && formulaire !== null ? (
            <div className="entre flex max-w-[60ch] flex-col gap-2">
              <label htmlFor={champId} className="text-[17px] font-semibold">
                {formulaire === "refuser" ? "Pourquoi ?" : "Que faut-il changer ?"}
              </label>
              <textarea
                id={champId}
                value={raison}
                rows={2}
                autoFocus
                required
                aria-invalid={erreur}
                aria-describedby={erreur ? erreurId : undefined}
                onChange={(e) => {
                  setRaison(e.target.value);
                  if (erreur) setErreur(false);
                }}
                className={cn(
                  "w-full rounded-lg border bg-transparent p-3 text-[16px]",
                  erreur ? "border-reject-texte" : "border-input",
                )}
              />
              {erreur ? (
                <p id={erreurId} role="alert" className="text-[14px] text-reject-texte">
                  Écris une raison en quelques mots. PROME en a besoin pour apprendre.
                </p>
              ) : null}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={confirmer}
                  className={cn(
                    "inline-flex items-center rounded-xl px-5 text-[17px] font-semibold",
                    hauteur,
                    appui,
                    formulaire === "refuser"
                      ? "border-[1.5px] border-reject-texte text-reject-texte"
                      : "bg-ink text-frost",
                  )}
                >
                  {formulaire === "refuser" ? "Confirmer le refus" : "Confirmer le changement"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFormulaire(null);
                    setErreur(false);
                  }}
                  className={cn(
                    "inline-flex items-center px-3 text-[17px] font-semibold text-secondaire underline decoration-1 underline-offset-[6px]",
                    hauteur,
                  )}
                >
                  Annuler
                </button>
              </div>
            </div>
          ) : null}

          {statut !== "en_attente" ? (
            <div
              role="status"
              className={cn("entre flex flex-col gap-1 border-l-[3px] pl-4", TON[statut].onglet)}
            >
              <p className="etiquette text-secondaire">Après ta décision</p>
              <p className="texte max-w-[60ch]">{retient}</p>
              <div className="flex flex-wrap gap-x-6">
                <button
                  type="button"
                  onClick={rouvrir}
                  className="inline-flex min-h-11 items-center text-[14px] text-secondaire underline underline-offset-4"
                >
                  Rouvrir la décision
                </button>
                <button
                  type="button"
                  aria-expanded={detail}
                  aria-controls={detailId}
                  onClick={() => setDetail((d) => !d)}
                  className="inline-flex min-h-11 items-center text-[14px] text-secondaire underline underline-offset-4"
                >
                  {detail ? "Masquer le détail" : "Voir le détail"}
                </button>
              </div>
            </div>
          ) : null}
        </div>

        {etapes.length > 0 ? (
          <aside
            aria-label="Ce que PROME a lu"
            className="flex flex-col gap-4 xl:border-l xl:border-trait xl:pl-6"
          >
            <h3 className="etiquette text-secondaire">Ce que PROME a lu</h3>
            <ol className="flex flex-col gap-4">
              {etapes.map((e) => (
                <li key={`${e.source}-${e.detail}`} className="flex flex-col gap-0.5">
                  <span className="etiquette text-vermilion-texte">{LIBELLE_SOURCE[e.source]}</span>
                  <span className="text-[15px] leading-snug">{e.detail}</span>
                </li>
              ))}
            </ol>
          </aside>
        ) : null}
      </div>

      <div id={detailId} className="pliant" data-ouvert={detail} inert={!detail}>
        <div>
        <div className="grid gap-x-10 gap-y-8 border-t border-trait pt-6 lg:grid-cols-[3fr_2fr]">
          <section className="flex flex-col gap-2">
            <h3 className="etiquette text-secondaire">Preuve</h3>
            <ul className="flex flex-col">
              {decision.preuves.map((p) => (
                <li
                  key={`${p.texte}-${p.valeur ?? ""}`}
                  className="flex flex-wrap items-center justify-between gap-x-4 border-t border-trait py-1 text-[16px] first:border-t-0"
                >
                  <span>{p.texte}</span>
                  <Chiffre valeur={p.valeur ?? "Voir la source"} source={p.source} />
                </li>
              ))}
            </ul>
          </section>
          <div className="flex flex-col gap-6">
            <section className="flex flex-col gap-2">
              <h3 className="etiquette text-secondaire">Suivi</h3>
              <p className="text-[16px] leading-normal">{decision.suivi}</p>
              {decision.effet_mesure ? (
                <p className="font-mono text-[13px] text-secondaire">
                  Effet mesuré : {decision.effet_mesure}
                </p>
              ) : null}
            </section>
            {decision.regle_source ? (
              <section className="flex flex-col gap-2">
                <h3 className="etiquette text-secondaire">Règle</h3>
                <p className="text-[15px] leading-normal text-secondaire">
                  {decision.regle_source}
                </p>
              </section>
            ) : null}
          </div>
        </div>
        </div>
      </div>
    </article>
  );
}
