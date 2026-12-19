"use client";

import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { BadgeEspace, BadgeMoteur, BadgeStatut, PastilleGain } from "./badges";
import { Chiffre } from "./Chiffre";
import {
  formatHorodatage,
  retientParDefaut,
  type Decision,
  type StatutDecision,
} from "./decision";

type Props = {
  decision: Decision;
  /** Called when the human accepts, edits or refuses. Nothing leaves without this click. */
  onDecide?: (statut: StatutDecision, raison?: string) => void;
  /** 56 px targets, for gloved hands on the technician space. */
  tactile?: boolean;
  className?: string;
};

function Bloc({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-[14px] font-medium text-secondaire">{titre}</h3>
      {children}
    </section>
  );
}

/** The master component: one decision, five blocks in a fixed order, three human actions. */
export function DecisionCard({ decision, onDecide, tactile = false, className }: Props) {
  const [statut, setStatut] = useState<StatutDecision>(decision.statut);
  const [formulaire, setFormulaire] = useState<null | "modifier" | "refuser">(null);
  const [raison, setRaison] = useState(decision.raison_du_refus ?? "");
  const [erreur, setErreur] = useState(false);
  const [docOuvert, setDocOuvert] = useState<string | null>(null);
  const champId = useId();
  const erreurId = useId();

  const hauteur = tactile ? "min-h-14" : "min-h-12";
  const bouton = cn(
    "inline-flex items-center justify-center rounded-lg px-5 text-[16px] font-semibold",
    hauteur,
  );

  function decider(suivant: StatutDecision, motif?: string) {
    setStatut(suivant);
    setFormulaire(null);
    setErreur(false);
    onDecide?.(suivant, motif);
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
    setStatut("en_attente");
    setRaison("");
    setFormulaire(null);
    setErreur(false);
  }

  const retient =
    statut === "acceptee" && decision.retient
      ? decision.retient
      : retientParDefaut(statut, raison.trim());

  return (
    <article
      aria-label={`Décision : ${decision.detection}`}
      className={cn(
        "flex flex-col gap-6 rounded-xl border border-trait bg-surface p-5 text-texte md:p-6",
        className,
      )}
    >
      <header className="flex flex-wrap items-center gap-2">
        <BadgeEspace espace={decision.espace} />
        <BadgeStatut statut={statut} />
        {decision.moteur ? <BadgeMoteur moteur={decision.moteur} /> : null}
        {decision.horodatage ? (
          <time
            dateTime={decision.horodatage}
            className="ml-auto font-mono text-[13px] text-secondaire"
          >
            {formatHorodatage(decision.horodatage)}
          </time>
        ) : null}
      </header>

      <Bloc titre="Contexte">
        <ul className="flex flex-wrap gap-2">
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
                    "inline-flex min-h-11 items-center rounded-full border px-4 font-mono text-[14px]",
                    ouvert ? "border-texte" : "border-trait",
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
      </Bloc>

      <Bloc titre="Détection">
        <p
          className={cn(
            "leading-tight font-bold tracking-tight",
            decision.critique && "border-l-[3px] border-vermilion pl-4",
          )}
          style={{ fontSize: "calc(var(--taille-texte) * 1.5)" }}
        >
          {decision.detection}
        </p>
      </Bloc>

      <Bloc titre="Preuve">
        <ul className="flex flex-col">
          {decision.preuves.map((p) => (
            <li
              key={`${p.texte}-${p.valeur ?? ""}`}
              className="texte flex flex-wrap items-center justify-between gap-x-4 border-t border-trait py-1 first:border-t-0"
            >
              <span>{p.texte}</span>
              <Chiffre valeur={p.valeur ?? "Voir la source"} source={p.source} />
            </li>
          ))}
        </ul>
      </Bloc>

      <Bloc titre="Recommandation">
        <p className="texte font-medium">{decision.recommandation}</p>
        {decision.gain ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Chiffre
              cle
              valeur={decision.gain}
              source={decision.gain_source ?? "source non renseignée"}
            />
            {decision.gain_detail ? <span className="texte">{decision.gain_detail}</span> : null}
            {decision.gain_type ? <PastilleGain type={decision.gain_type} /> : null}
          </div>
        ) : null}
        {decision.regle_source ? (
          <p className="font-mono text-[13px] text-secondaire">Règle : {decision.regle_source}</p>
        ) : null}
      </Bloc>

      <Bloc titre="Suivi">
        <p className="texte">{decision.suivi}</p>
        {decision.effet_mesure ? (
          <p className="font-mono text-[13px] text-secondaire">
            Effet mesuré : {decision.effet_mesure}
          </p>
        ) : null}
      </Bloc>

      <footer className="flex flex-col gap-3 border-t border-trait pt-5">
        {statut === "en_attente" && formulaire === null ? (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => decider("acceptee")}
                className={cn(bouton, "bg-keep-fort text-white")}
              >
                Accepter
              </button>
              <button
                type="button"
                onClick={() => setFormulaire("modifier")}
                className={cn(bouton, "border border-texte text-texte")}
              >
                Modifier
              </button>
              <button
                type="button"
                onClick={() => setFormulaire("refuser")}
                className={cn(bouton, "border border-reject-texte text-reject-texte")}
              >
                Refuser
              </button>
            </div>
            <p className="text-[14px] text-secondaire">Rien ne part sans ton clic.</p>
          </>
        ) : null}

        {statut === "en_attente" && formulaire !== null ? (
          <div className="flex flex-col gap-2">
            <label htmlFor={champId} className="text-[16px] font-semibold">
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
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={confirmer}
                className={cn(
                  bouton,
                  formulaire === "refuser"
                    ? "border border-reject-texte text-reject-texte"
                    : "border border-texte text-texte",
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
                className={cn(bouton, "text-texte underline underline-offset-4")}
              >
                Annuler
              </button>
            </div>
          </div>
        ) : null}

        {statut !== "en_attente" ? (
          <div role="status" className="flex flex-col gap-1">
            <p className="text-[14px] font-medium text-secondaire">Ce que PROME retient</p>
            <p className="texte">{retient}</p>
            <button
              type="button"
              onClick={rouvrir}
              className="inline-flex min-h-11 items-center self-start text-[14px] text-secondaire underline underline-offset-4"
            >
              Rouvrir la décision
            </button>
          </div>
        ) : null}
      </footer>
    </article>
  );
}
