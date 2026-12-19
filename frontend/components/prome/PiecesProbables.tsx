"use client";

import { useId, useState, type FormEvent } from "react";
import type { Fiche, LeconJournal, PieceProposee, StatutLecon } from "@/lib/api/types";
import { useLecons } from "@/lib/client";
import { PIECES_PROBABLES } from "@/lib/mocks/decisions";
import { cn } from "@/lib/utils";
import { Chiffre } from "./Chiffre";
import { en } from "./anglais";
import { milliers } from "./depuis-api";
import { notifier } from "./notifs";

const VERDICT: Record<StatutLecon, { titre: string; mot: string; onglet: string }> = {
  gardee: { titre: "Lesson kept", mot: "text-keep-texte", onglet: "border-keep" },
  regle_humaine: { titre: "Human instruction", mot: "text-keep-texte", onglet: "border-keep" },
  rejetee: { titre: "Lesson rejected", mot: "text-reject-texte", onglet: "border-reject" },
  pas_assez_de_cas: { titre: "Not enough cases", mot: "text-edit-texte", onglet: "border-edit" },
};

const pourcent = (taux: number) => `${Math.round(taux * 100)}%`;

/** The verdict of the engine on a correction, with its own figures. */
function Verdict({ lecon }: { lecon: LeconJournal }) {
  const v = VERDICT[lecon.statut];
  return (
    <div role="status" className={cn("entre flex flex-col gap-1 border-l-[3px] pl-4", v.onglet)}>
      <p className={cn("etiquette", v.mot)}>{v.titre}</p>
      <p className="text-[16px] leading-snug font-medium">{en(lecon.texte)}</p>
      <p className="text-[14px] leading-snug text-secondaire">
        {lecon.avant !== null && lecon.apres !== null && lecon.nbCasTestes !== null
          ? `${pourcent(lecon.avant)} without the rule, ${pourcent(lecon.apres)} with it, on ${milliers(lecon.nbCasTestes)} past breakdowns. `
          : null}
        {en(lecon.motif)}
      </p>
    </div>
  );
}

type Props = {
  pieces: PieceProposee[];
  fiche: Fiche;
  /** The lesson found by PROME itself has ordered this list: its measured effect is shown. */
  lecon?: boolean;
};

/**
 * The probable parts and where they are. A human who knows better says which one
 * it was and why: PROME tests that idea on the past breakdowns, on the spot.
 */
export function PiecesProbables({ pieces, fiche, lecon = false }: Props) {
  const { corriger } = useLecons();
  const [corrige, setCorrige] = useState<PieceProposee | null>(null);
  const [verdict, setVerdict] = useState<LeconJournal | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const champId = useId();

  async function envoyer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const raison = String(new FormData(e.currentTarget).get("raison") ?? "").trim();
    if (!corrige || raison === "") {
      setErreur("Write a reason in a few words. PROME needs it to learn.");
      return;
    }
    setEnCours(true);
    setErreur(null);
    try {
      const l = await corriger({
        champ: "piece",
        propose: pieces[0].ref,
        decide: corrige.ref,
        raison,
        fiche,
      });
      setVerdict(l);
      setCorrige(null);
      notifier({
        id: `correction-${l.id}`,
        ton: l.statut === "gardee" ? "appris" : "a_tester",
        titre: `${VERDICT[l.statut].titre} after your correction`,
        texte: en(l.texte),
        detail: en(l.motif),
      });
    } catch (cause) {
      setErreur(cause instanceof Error ? cause.message : "The correction was not sent. Try again.");
    } finally {
      setEnCours(false);
    }
  }

  return (
    <section aria-label="Likely parts" className="flex flex-col gap-3">
      <h3 className="text-[15px] font-semibold">Likely parts, and where they are</h3>
      {lecon ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <Chiffre
            cle
            valeur={PIECES_PROBABLES.avec}
            source={PIECES_PROBABLES.source}
            className="no-underline"
          />
          <p className="max-w-[34ch] flex-1 basis-60 text-[15px] leading-snug text-secondaire">
            of past breakdowns: the part fitted was in the top 3. It was{" "}
            {PIECES_PROBABLES.sans} before the lesson PROME found on its own.
          </p>
        </div>
      ) : null}
      <ol className="flex flex-col">
        {pieces.map((piece, i) => (
          <li
            key={piece.ref}
            className="flex flex-wrap items-center gap-x-4 gap-y-0.5 border-t border-trait py-3"
          >
            <span aria-hidden className="titre w-6 text-[26px]">
              {i + 1}
            </span>
            <span className="flex min-w-0 flex-1 basis-52 flex-col gap-0.5">
              <span className="text-[16px] leading-snug font-semibold">{en(piece.libelle)}</span>
              <span className="text-[14px] leading-snug text-secondaire">
                {en(piece.disponibilite.texte)}
                {piece.camions.length > 0
                  ? ` · in the van of ${piece.camions.map((c) => c.prenom).join(", ")}`
                  : null}
              </span>
            </span>
            <span
              title={`Source: ${piece.ref}, past breakdowns of this machine and this brand`}
              className="text-[14px] font-medium tabular-nums"
            >
              {milliers(piece.casSemblables)} case{piece.casSemblables > 1 ? "s" : ""}
            </span>
            {i > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setCorrige(piece);
                  setErreur(null);
                }}
                aria-pressed={corrige === piece}
                className="inline-flex min-h-11 items-center text-[14px] font-medium text-secondaire underline decoration-1 underline-offset-4 hover:text-texte"
              >
                It is this one
              </button>
            ) : null}
          </li>
        ))}
      </ol>

      {corrige ? (
        <form onSubmit={envoyer} className="entre flex flex-col gap-2 border-l-[3px] border-edit pl-4">
          <label htmlFor={champId} className="text-[16px] font-semibold">
            Why {en(corrige.libelle)} first?
          </label>
          <input
            id={champId}
            key={corrige.ref}
            name="raison"
            autoFocus
            maxLength={200}
            placeholder="It makes a noise before it stops"
            aria-invalid={erreur !== null}
            className="min-h-12 w-full rounded-lg border border-input bg-transparent px-3 text-[16px]"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={enCours}
              className="inline-flex min-h-12 items-center rounded-xl bg-ink px-5 text-[16px] font-semibold text-frost transition-transform duration-150 active:scale-[0.97] disabled:opacity-50"
            >
              {enCours ? "PROME is testing" : "Test on the history"}
            </button>
            <button
              type="button"
              onClick={() => setCorrige(null)}
              className="inline-flex min-h-12 items-center px-3 text-[16px] font-semibold text-secondaire underline decoration-1 underline-offset-[6px]"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}
      {erreur ? (
        <p role="alert" className="text-[14px] text-reject-texte">
          {erreur}
        </p>
      ) : null}
      {verdict ? <Verdict lecon={verdict} /> : null}
    </section>
  );
}
