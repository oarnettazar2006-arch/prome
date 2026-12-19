"use client";

import { useEffect, useRef, useState } from "react";
import type { AppelsResponse } from "@/lib/api/types";
import appelExemple from "@/lib/mocks/appels.json";
import { decisionAppel } from "@/lib/mocks/decisions";
import { DecisionCard } from "./DecisionCard";
import { Attente, Vide } from "./Etats";
import { Etapes, SourcesBar } from "./SourcesBar";
import type { SourceId } from "./decision";

const appel = appelExemple as AppelsResponse;
const MOTS = appel.transcription.split(" ");
const ETAPES = decisionAppel.etapes ?? [];
// Each step shows once enough of the call has been heard. With the engine,
// the steps will arrive from the server as they really happen.
const SEUILS = ETAPES.map((_, i) => Math.ceil(((i + 1) * MOTS.length) / (ETAPES.length + 1)));

type Phase = "repos" | "appel" | "fini";

/** Customer service and planning: the call on the left (40 %), the decision on the right (60 %). */
export function AppelScene() {
  const [phase, setPhase] = useState<Phase>("repos");
  const [nbMots, setNbMots] = useState(0);
  const minuteur = useRef<ReturnType<typeof setInterval> | null>(null);

  function arreter() {
    if (minuteur.current !== null) {
      clearInterval(minuteur.current);
      minuteur.current = null;
    }
  }

  useEffect(() => arreter, []);

  function lancer() {
    arreter();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setNbMots(MOTS.length);
      setPhase("fini");
      return;
    }
    let n = 0;
    setNbMots(0);
    setPhase("appel");
    minuteur.current = setInterval(() => {
      n += 1;
      setNbMots(n);
      if (n >= MOTS.length) {
        arreter();
        setPhase("fini");
      }
    }, 240);
  }

  function remettre() {
    arreter();
    setNbMots(0);
    setPhase("repos");
  }

  const nbEtapes = phase === "fini" ? ETAPES.length : SEUILS.filter((s) => nbMots >= s).length;
  const visibles = ETAPES.slice(0, nbEtapes);
  const lues = [...new Set(visibles.map((e) => e.source))] as SourceId[];
  const enCours = phase === "appel" && nbEtapes < ETAPES.length ? ETAPES[nbEtapes].source : null;

  return (
    <div className="mx-auto grid w-full max-w-7xl flex-1 gap-6 px-4 py-6 sm:px-8 lg:grid-cols-[2fr_3fr] lg:gap-8">
      <section aria-label="Appel en direct" className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-[24px] font-bold">Appel en direct</h1>
          <p role="status" className="flex items-center gap-2 font-mono text-[14px]">
            {phase === "appel" ? (
              <>
                <span aria-hidden className="size-2.5 animate-pulse rounded-full bg-vermilion" />
                PROME écoute
              </>
            ) : phase === "fini" ? (
              "Appel terminé"
            ) : (
              <span className="text-secondaire">Aucun appel en cours</span>
            )}
          </p>
        </div>

        {/* Running text, never chat bubbles. */}
        <div
          aria-live="polite"
          className="min-h-40 rounded-xl border border-trait bg-surface p-5"
        >
          {nbMots === 0 ? (
            <p className="texte text-secondaire">
              Le texte de l&apos;appel s&apos;écrira ici, mot après mot.
            </p>
          ) : (
            <p className="texte">{MOTS.slice(0, nbMots).join(" ")}</p>
          )}
        </div>

        <SourcesBar lues={lues} enCours={enCours} />
        <Etapes etapes={visibles} />

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={lancer}
            disabled={phase === "appel"}
            className="inline-flex min-h-12 items-center rounded-lg bg-ink px-5 text-[16px] font-semibold text-frost disabled:pointer-events-none disabled:opacity-50"
          >
            {phase === "fini" ? "Rejouer l'appel d'exemple" : "Lancer l'appel d'exemple"}
          </button>
          {phase !== "repos" ? (
            <button
              type="button"
              onClick={remettre}
              className="inline-flex min-h-12 items-center rounded-lg border border-texte px-5 text-[16px] font-semibold"
            >
              Remettre à zéro
            </button>
          ) : null}
        </div>
      </section>

      <section aria-label="Décision" className="flex flex-col gap-4">
        {phase === "repos" ? (
          <Vide
            titre="Pas encore de décision"
            detail="Elle se construit pendant l'appel : la machine, son historique, la pièce, le technicien."
          />
        ) : null}
        {phase === "appel" ? (
          <Attente
            titre="PROME prépare la décision"
            detail={
              nbEtapes === 0
                ? "Il attend de reconnaître le client."
                : `${nbEtapes} source${nbEtapes > 1 ? "s" : ""} lue${nbEtapes > 1 ? "s" : ""} sur ${ETAPES.length}.`
            }
          />
        ) : null}
        {phase === "fini" ? (
          <>
            <p className="font-mono text-[14px] text-secondaire">
              Gravité proposée : {appel.gravite.niveau}. {appel.gravite.raisons.join(". ")}.
            </p>
            <DecisionCard decision={decisionAppel} />
          </>
        ) : null}
      </section>
    </div>
  );
}
