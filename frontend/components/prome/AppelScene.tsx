"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { appelExemple as appel } from "@/lib/mocks/appels";
import { PIECES_PROBABLES, decisionAppel } from "@/lib/mocks/decisions";
import { propositionsExemple } from "@/lib/mocks/propositions";
import { cn } from "@/lib/utils";
import { Cheminement } from "./Cheminement";
import { BILAN_APPEL, PAS_APPEL } from "./cheminement-donnees";
import { DecisionCard } from "./DecisionCard";
import { LIBELLE_STATUT, type StatutDecision } from "./decision";
import { Vide } from "./Etats";
import { notifier } from "./notifs";
import { Ondes, Orbe } from "./Orbe";
import { Portrait } from "./Portrait";

const MOTS = appel.transcription.split(" ");
const NB_ECOUTE = PAS_APPEL.filter((p) => p.moment === "ecoute").length;
const NB_ANALYSE = PAS_APPEL.length - NB_ECOUTE;
// A listening step shows once enough of the call has been heard. With the engine,
// the steps will arrive from the server as they really happen.
const SEUILS = Array.from({ length: NB_ECOUTE }, (_, i) =>
  Math.ceil(((i + 1) * MOTS.length) / (NB_ECOUTE + 1)),
);
const MOT_MS = 240;
const ANALYSE_MS = 420;
// The line of reasoning sits next to the card: the card does not repeat it.
const DECISION = { ...decisionAppel, etapes: undefined };
/** The technician the engine proposes for this call, with its reasons. */
const TECHNICIEN = propositionsExemple.technicien;
const CLIENT = appel.fiche.client;

type Phase = "repos" | "ecoute" | "analyse" | "fini";

/** The call row takes the colour of what the human decided. */
const TON_STATUT: Record<StatutDecision, { onglet: string; mot: string }> = {
  en_attente: { onglet: "border-vermilion", mot: "text-vermilion-texte" },
  acceptee: { onglet: "border-keep", mot: "text-keep-texte" },
  modifiee: { onglet: "border-edit", mot: "text-edit-texte" },
  refusee: { onglet: "border-reject", mot: "text-reject-texte" },
};

/** A long word is a louder moment of the voice: enough to move the orb of the example. */
function niveauDuMot(mot: string): number {
  return Math.min(1, 0.3 + mot.replace(/[^\p{L}]/gu, "").length / 11);
}

/** 7 becomes "00:07". */
function chrono(secondes: number): string {
  const m = Math.floor(secondes / 60);
  const s = secondes % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/**
 * Customer service and planning. The live call on the left. In the middle the orb
 * while PROME listens and chooses, then the decision. On the right, its line of
 * reasoning, written step by step as it happens.
 */
export function AppelScene() {
  const [phase, setPhase] = useState<Phase>("repos");
  const [nbMots, setNbMots] = useState(0);
  const [nbAnalyse, setNbAnalyse] = useState(0);
  const [niveau, setNiveau] = useState(0);
  const [statut, setStatut] = useState<StatutDecision>("en_attente");
  const minuteur = useRef<ReturnType<typeof setInterval> | null>(null);
  const attente = useRef<ReturnType<typeof setTimeout> | null>(null);

  function arreter() {
    if (minuteur.current !== null) clearInterval(minuteur.current);
    if (attente.current !== null) clearTimeout(attente.current);
    minuteur.current = null;
    attente.current = null;
  }

  useEffect(() => arreter, []);

  function terminer() {
    setNbMots(MOTS.length);
    setNbAnalyse(NB_ANALYSE);
    setNiveau(0);
    setPhase("fini");
    // What an older breakdown taught PROME has just helped on this one: say it.
    const lecon = propositionsExemple.leconsAppliquees.find((l) => l.appliquee);
    if (lecon) {
      notifier({
        id: `lecon-${lecon.id ?? lecon.texte}`,
        ton: "appris",
        titre: "Une leçon a servi sur cet appel",
        texte: lecon.texte,
        detail:
          lecon.id === PIECES_PROBABLES.lecon
            ? `Pièce posée parmi les 3 probables : ${PIECES_PROBABLES.sans} avant, ${PIECES_PROBABLES.avec} depuis. PROME l'a trouvée seul.`
            : undefined,
      });
    }
  }

  function analyser() {
    let a = 0;
    setNiveau(0);
    setPhase("analyse");
    minuteur.current = setInterval(() => {
      a += 1;
      setNbAnalyse(a);
      if (a >= NB_ANALYSE) {
        arreter();
        attente.current = setTimeout(terminer, 650);
      }
    }, ANALYSE_MS);
  }

  function lancer() {
    arreter();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      terminer();
      return;
    }
    let n = 0;
    setNbMots(0);
    setNbAnalyse(0);
    setStatut("en_attente");
    setPhase("ecoute");
    minuteur.current = setInterval(() => {
      n += 1;
      setNbMots(n);
      setNiveau(niveauDuMot(MOTS[n - 1] ?? ""));
      if (n >= MOTS.length) {
        arreter();
        analyser();
      }
    }, MOT_MS);
  }

  function remettre() {
    arreter();
    setNbMots(0);
    setNbAnalyse(0);
    setNiveau(0);
    setStatut("en_attente");
    setPhase("repos");
  }

  const enDirect = phase === "ecoute" || phase === "analyse";
  const nbEcoute = phase === "repos" ? 0 : SEUILS.filter((s) => nbMots >= s).length;
  const visibles = phase === "fini" ? PAS_APPEL.length : nbEcoute + nbAnalyse;
  // The engine leaves the client or the machine empty when it did not recognise them.
  const { client, machine, symptome } = appel.fiche;
  const reconnu = nbEcoute >= 2 && client !== null;
  const panne = [machine && nbEcoute >= 3 ? `${machine.type} ${machine.marque}` : null, symptome]
    .filter(Boolean)
    .join(", ");
  const etatOrbe = phase === "ecoute" ? "ecoute" : phase === "analyse" ? "analyse" : "repos";
  const duree = chrono(Math.floor((nbMots * MOT_MS) / 1000));

  return (
    <div className="grid flex-1 lg:grid-cols-[minmax(0,21rem)_minmax(0,1fr)]">
      {/* The live island, in the top bar: what PROME is doing right now. */}
      {enDirect ? (
        <div className="pointer-events-none fixed top-[13px] left-[calc(50%+36px)] z-40 hidden -translate-x-1/2 md:block">
          <p className="ile">
            <Orbe etat={etatOrbe} niveau={niveau} className="text-[26px]" />
            <span>{phase === "ecoute" ? "PROME écoute" : "PROME choisit"}</span>
            <Ondes
              actif={phase === "ecoute"}
              niveau={niveau}
              className="text-[16px] text-vermilion"
            />
            <span className="font-medium text-frost/70">{duree}</span>
          </p>
        </div>
      ) : null}

      <section
        aria-label="Appels en direct"
        className="flex flex-col border-b border-trait lg:border-r lg:border-b-0"
      >
        <div className="flex items-baseline justify-between gap-3 px-5 pt-5 pb-3">
          <h2 className="text-[15px] font-semibold">Appels en direct</h2>
          <p className="text-[13px] text-secondaire">{enDirect ? "1 en cours" : "Aucun en cours"}</p>
        </div>

        {/* The call, as one row: a vermilion tab while it waits for a decision. */}
        <div
          className={cn(
            "flex items-center gap-4 border-l-[3px] px-5 py-4 transition-colors duration-500",
            phase === "repos"
              ? "border-transparent"
              : cn("bg-papier", phase === "fini" ? TON_STATUT[statut].onglet : "border-vermilion"),
          )}
        >
          <Orbe etat={etatOrbe} niveau={niveau} className="text-[60px]" />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p role="status" className="etiquette flex items-center gap-2.5">
              {phase === "ecoute" ? (
                <span className="text-vermilion-texte">PROME écoute</span>
              ) : phase === "analyse" ? (
                <span className="text-vermilion-texte">PROME choisit</span>
              ) : phase === "fini" ? (
                <span className={TON_STATUT[statut].mot}>
                  {statut === "en_attente" ? "À décider" : LIBELLE_STATUT[statut]}
                </span>
              ) : (
                <span className="text-secondaire">En attente d&apos;un appel</span>
              )}
              {enDirect ? <span className="ml-auto text-secondaire">{duree}</span> : null}
            </p>
            <p className="truncate text-[17px] font-semibold">
              {reconnu && client ? client.nom : "Appel d'exemple"}
            </p>
            <p className="text-[14px] leading-snug text-secondaire">
              {reconnu && panne ? panne : "Une vraie machine du jeu de données de Brévane."}
            </p>
          </div>
        </div>

        {/* Running text, never chat bubbles. Each word lands in vermilion, then settles. */}
        <div aria-live="polite" className="min-h-40 border-t border-trait px-5 py-5">
          <h2 className="mb-2 flex items-center gap-2.5 text-[13px] font-medium text-secondaire">
            Ce que dit le client
            <Ondes
              actif={phase === "ecoute"}
              niveau={niveau}
              className={cn(
                "text-[13px] transition-opacity duration-300",
                phase === "ecoute" ? "text-vermilion opacity-100" : "opacity-0",
              )}
            />
          </h2>
          {nbMots === 0 ? (
            <p className="texte text-secondaire">
              Le texte de l&apos;appel s&apos;écrira ici, mot après mot.
            </p>
          ) : (
            <p className="texte">
              {MOTS.slice(0, nbMots).map((m, i) => (
                <span key={i} className={phase === "ecoute" ? "mot" : undefined}>
                  {m}{" "}
                </span>
              ))}
            </p>
          )}
        </div>

        {phase === "fini" ? (
          <div className="entre border-t border-trait px-5 py-5">
            <h2 className="mb-3 text-[13px] font-medium text-secondaire">
              À savoir · gravité proposée {appel.gravite.niveau}
            </h2>
            <ul className="flex flex-col gap-2">
              {appel.gravite.raisons.map((r) => (
                <li key={r} className="border-l-[3px] border-vermilion pl-4 text-[16px] font-medium">
                  {r}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {/* Who PROME proposes to send, and where: a face and a place, not only names. */}
        {phase === "fini" && TECHNICIEN ? (
          <div
            className="entre flex flex-col gap-4 border-t border-trait px-5 py-5"
            style={{ "--i": 2 } as CSSProperties}
          >
            <h2 className="text-[13px] font-medium text-secondaire">Qui envoyer, et où</h2>
            <div className="flex items-center gap-3.5">
              <Portrait prenom={TECHNICIEN.prenom} className="text-[52px]" />
              <div className="flex min-w-0 flex-col gap-0.5">
                <p className="text-[17px] leading-tight font-semibold">
                  {TECHNICIEN.prenom}
                  <span className="font-normal text-secondaire"> · {TECHNICIEN.matricule}</span>
                </p>
                <p className="text-[14px] leading-snug text-secondaire">
                  {TECHNICIEN.raisons.slice(0, 3).join(" · ")}
                </p>
              </div>
            </div>
            <figure className="flex flex-col gap-1.5">
              <Image
                src="/brand/photos/cuisine-client.webp"
                alt="Cuisine d'une crêperie (image générée par IA)"
                width={960}
                height={720}
                sizes="(min-width: 80rem) 300px, 90vw"
                className="aspect-[16/8] w-full rounded-lg object-cover"
              />
              <figcaption className="text-[13px] leading-snug text-secondaire">
                {CLIENT ? `${CLIENT.nom}, ${CLIENT.ville}. ` : null}
                Photo et portrait d&apos;exemple, générés par IA.
              </figcaption>
            </figure>
          </div>
        ) : null}

        <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-2 border-t border-trait px-5 py-4">
          <button
            type="button"
            onClick={lancer}
            disabled={enDirect}
            className="inline-flex min-h-12 items-center rounded-xl bg-ink px-5 text-[16px] font-semibold text-frost transition-[transform,opacity] duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40"
          >
            {phase === "fini" ? "Rejouer l'appel d'exemple" : "Lancer l'appel d'exemple"}
          </button>
          {phase !== "repos" ? (
            <button
              type="button"
              onClick={remettre}
              className="inline-flex min-h-12 items-center px-3 text-[16px] font-semibold text-secondaire underline decoration-1 underline-offset-[6px]"
            >
              Remettre à zéro
            </button>
          ) : null}
        </div>
      </section>

      <section
        aria-label="Décision"
        className="grid content-start gap-x-10 gap-y-10 px-5 py-8 md:px-10 md:py-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,17rem)]"
      >
        <div className="@container min-w-0">
          {phase === "repos" ? (
            <Vide
              titre="Pas encore de décision"
              detail="Elle se construit pendant l'appel : la machine, son historique, la pièce, le technicien."
            />
          ) : null}
          {enDirect ? (
            <div role="status" className="flex flex-col items-start gap-7">
              <Orbe etat={etatOrbe} niveau={niveau} className="m-8 text-[128px]" />
              <div className="flex flex-col gap-2">
                <h2 className="titre text-[clamp(32px,8cqi,56px)]">
                  {phase === "ecoute" ? "PROME écoute" : "PROME choisit"}
                </h2>
                <p className="texte max-w-[44ch] text-secondaire">
                  {phase === "analyse"
                    ? "L'appel est compris. Il compare les pièces probables et les techniciens."
                    : nbEcoute === 0
                      ? "Il attend de reconnaître le client."
                      : `${nbEcoute} étape${nbEcoute > 1 ? "s" : ""} sur ${NB_ECOUTE} pendant que le client parle.`}
                </p>
              </div>
            </div>
          ) : null}
          {phase === "fini" ? <DecisionCard decision={DECISION} onDecide={setStatut} /> : null}
        </div>

        <Cheminement
          pas={PAS_APPEL}
          visibles={phase === "fini" ? undefined : visibles}
          enCours={enDirect}
          bilan={phase === "fini" ? BILAN_APPEL : undefined}
          className="pb-24 xl:border-l xl:border-trait xl:pl-6"
        />
      </section>
    </div>
  );
}
