"use client";

import { useEffect, useId, useState, type CSSProperties, type FormEvent } from "react";
import { flushSync } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronDown, Phone, PhoneOff } from "lucide-react";
import type { AppelsResponse, MoteurDetail, OptionTechnicien } from "@/lib/api/types";
import { useAppel } from "@/lib/client";
import { appelExemple } from "@/lib/mocks/appels";
import { PIECES_PROBABLES } from "@/lib/mocks/decisions";
import { cn } from "@/lib/utils";
import { en, enListe } from "./anglais";
import { Boucle } from "./Boucle";
import { ChoixTechnicien } from "./ChoixTechnicien";
import { Cheminement } from "./Cheminement";
import { bilanDeLAppel, pasDeLAppel } from "./cheminement-donnees";
import { DecisionCard } from "./DecisionCard";
import { decisionDeLAppel } from "./decision-appel";
import { LIBELLE_STATUT, type StatutDecision } from "./decision";
import { jourFr } from "./depuis-api";
import { Vide } from "./Etats";
import { notifier } from "./notifs";
import { Ondes, Orbe } from "./Orbe";
import { PiecesProbables } from "./PiecesProbables";
import { QuestionAPoser } from "./QuestionAPoser";

/**
 * Calls typed in advance. They go to the same engine as a voice, word for word.
 * The words stay in French: the customer speaks French and the engine reads French.
 */
const EXEMPLES = [
  { nom: "Crêpes & Co, Nanterre", texte: appelExemple.transcription },
  {
    nom: "A customer who forgets their town",
    texte: "Bonjour, c'est Crêpes et Co, notre machine à glaçons ne fait plus de glace.",
  },
];

const LECTEUR: Record<MoteurDetail, string> = {
  modele_local: "local AI, on the Mac",
  claude: "Claude, online",
  regles: "simple rules",
};

/** The call row takes the colour of what the human decided. */
const TON_STATUT: Record<StatutDecision, { onglet: string; mot: string }> = {
  en_attente: { onglet: "border-vermilion", mot: "text-vermilion-texte" },
  acceptee: { onglet: "border-keep", mot: "text-keep-texte" },
  modifiee: { onglet: "border-edit", mot: "text-edit-texte" },
  refusee: { onglet: "border-reject", mot: "text-reject-texte" },
};

/** What the middle column shows. It follows the engine, one view transition behind. */
type Vue = "vide" | "direct" | "question" | "carte" | "rien";

/** The large orb and the emblem of the card share one view-transition name (globals.css). */
function peutTransiter(): boolean {
  return (
    typeof document !== "undefined" &&
    "startViewTransition" in document &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

const secondes = (ms: number) =>
  ms < 100 ? "less than 0.1\u00a0s" : `${(ms / 1000).toFixed(1)}\u00a0s`;

/** 7 becomes "00:07". */
function chrono(s: number): string {
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/** Seconds since the microphone opened. Mounted again at each call, so it starts from zero. */
function Duree() {
  const [s, setS] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setS((v) => v + 1), 1000);
    return () => clearInterval(t);
  }, []);
  return <span className="tabular-nums">{chrono(s)}</span>;
}

/** The form filling up while the client talks. An empty cell stays empty: PROME never guesses. */
function FicheVivante({ appel }: { appel: AppelsResponse | null }) {
  const { client, machine, symptome } = appel?.fiche ?? { client: null, machine: null, symptome: null };
  const lignes: Array<[string, string | null]> = [
    ["Customer", client && `${client.nom}, ${client.ville}`],
    ["Machine", machine && `${en(machine.type)} ${machine.marque}`],
    ["Fault", symptome && en(symptome)],
    [
      "Severity",
      appel && symptome
        ? `${appel.gravite.niveau} · ${enListe(appel.gravite.raisons).join(", ")}`
        : null,
    ],
  ];
  return (
    <dl className="flex w-full max-w-[36rem] flex-col">
      {lignes.map(([nom, valeur]) => (
        <div key={nom} className="flex min-h-10 items-baseline gap-4 border-t border-trait py-2">
          <dt className="etiquette w-20 shrink-0 text-secondaire">{nom}</dt>
          <dd
            key={valeur ?? "vide"}
            className={cn("text-[15px] leading-snug", valeur ? "entre font-semibold" : "text-secondaire")}
          >
            {valeur ?? "waiting"}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Customer service and planning, on one screen. On top, the loop of PROME: listen,
 * propose, decide, learn, driven by the real states of the engine. The live call on
 * the left. In the middle the large orb and the form while PROME listens; when the
 * engine is done the orb shrinks into the emblem of the decision card. On the right,
 * its line of reasoning, one line per step. Everything comes from the engine.
 */
export function AppelScene() {
  const a = useAppel();
  const { etat, appel, propositions, texte, erreur } = a;
  // One number per call: the card and the pieces start afresh with it.
  const [numero, setNumero] = useState(0);
  const [statut, setStatut] = useState<StatutDecision>("en_attente");
  const [choix, setChoix] = useState<OptionTechnicien | null>(null);
  const [plus, setPlus] = useState(false);
  const champId = useId();
  const plusId = useId();

  function commencer(action: () => void) {
    setNumero((n) => n + 1);
    setStatut("en_attente");
    setChoix(null);
    setPlus(false);
    action();
  }

  // What an older breakdown taught PROME has just helped on this one: say it.
  useEffect(() => {
    const lecon = propositions?.leconsAppliquees.find((l) => l.appliquee);
    if (!lecon) return;
    notifier({
      id: `lecon-${lecon.id}`,
      ton: "appris",
      titre: "A lesson helped on this call",
      texte: en(lecon.texte),
      detail:
        lecon.id === PIECES_PROBABLES.lecon
          ? `Part fitted among the 3 likely ones: ${PIECES_PROBABLES.sans} before, ${PIECES_PROBABLES.avec} since. PROME found it on its own.`
          : undefined,
    });
  }, [propositions]);

  const ecoute = etat === "ecoute";
  const calcul = etat === "calcul";
  const enDirect = ecoute || calcul;
  const fini = !enDirect && appel !== null;

  const mots = texte.split(/\s+/).filter(Boolean);
  // The engine gives no loudness: the orb moves each time new words arrive.
  const niveau = ecoute ? 0.35 + ((mots.length * 37) % 50) / 100 : 0;
  const etatOrbe = ecoute ? "ecoute" : calcul ? "analyse" : "repos";

  const fiche = appel?.fiche ?? null;
  const client = fiche?.client ?? null;
  const panne = [
    fiche?.machine && `${en(fiche.machine.type)} ${fiche.machine.marque}`,
    fiche?.symptome && en(fiche.symptome),
  ]
    .filter(Boolean)
    .join(", ");
  const question = appel?.questionsAPoser[0];
  const options = propositions?.options ?? [];
  const option = choix ?? options.find((o) => o.conseille) ?? options[0];
  const decision = fini && propositions ? decisionDeLAppel(appel, propositions, option) : null;
  const semblables = propositions?.pannesSemblables ?? [];
  const pieces = fini && fiche && propositions && propositions.pieces.length > 0;

  // What the engine says should be on screen, and what is on screen. Between the
  // listening orb and the decision card the change runs in a view transition: the orb
  // shrinks onto the emblem of the card, and back when a new call starts. Any other
  // change, or with reduced motion, is immediate.
  const cible: Vue = enDirect
    ? "direct"
    : decision
      ? "carte"
      : fini
        ? question
          ? "question"
          : "rien"
        : "vide";
  const [vue, setVue] = useState<Vue>(cible);
  const transite =
    ((vue === "direct" && cible === "carte") || (vue === "carte" && cible === "direct")) &&
    peutTransiter();
  if (vue !== cible && !transite) setVue(cible);

  useEffect(() => {
    if (!transite) return;
    const doc = document as Document & { startViewTransition: (maj: () => void) => unknown };
    doc.startViewTransition(() => flushSync(() => setVue(cible)));
  }, [transite, cible]);

  // The loop on top: -1 before a call, 0 listening, 1 proposing, 2 the human decides, 3 done.
  const temps =
    vue === "direct"
      ? ecoute
        ? 0
        : 1
      : vue === "carte"
        ? statut === "en_attente"
          ? 2
          : 3
        : vue === "vide"
          ? -1
          : 1;

  function ecrire(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const ecrit = String(new FormData(e.currentTarget).get("appel") ?? "").trim();
    if (ecrit !== "") commencer(() => a.envoyerTexte(ecrit));
  }

  function decider(suivant: StatutDecision) {
    setStatut(suivant);
    if (suivant === "acceptee" && option) void a.choisirTechnicien(option);
  }

  return (
    <div className="flex flex-1 flex-col lg:min-h-0">
      <Boucle temps={temps} />

      <div className="grid flex-1 lg:min-h-0 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]">
        {/* The live island, in the top bar: what PROME is doing right now. */}
        {enDirect ? (
          <div className="pointer-events-none fixed top-[13px] left-[calc(50%+36px)] z-40 hidden -translate-x-1/2 md:block">
            <p className="ile">
              <Orbe etat={etatOrbe} niveau={niveau} className="text-[26px]" />
              <span>{ecoute ? "PROME is listening" : "PROME is choosing"}</span>
              <Ondes actif={ecoute} niveau={niveau} className="text-[16px] text-vermilion" />
              {ecoute ? (
                <span className="font-medium text-frost/70">
                  <Duree key={numero} />
                </span>
              ) : null}
            </p>
          </div>
        ) : null}

        <section
          aria-label="Live call"
          className="flex flex-col border-b border-trait lg:min-h-0 lg:overflow-y-auto lg:border-r lg:border-b-0"
        >
          <div className="flex items-baseline justify-between gap-3 px-5 pt-4 pb-2">
            <h2 className="text-[14px] font-semibold">Live calls</h2>
            <p className="text-[12.5px] text-secondaire">{enDirect ? "1 in progress" : "None in progress"}</p>
          </div>

          {/* The call, as one row: a vermilion tab while it waits for a decision. */}
          <div
            className={cn(
              "flex items-center gap-3 border-l-[3px] px-5 py-3 transition-colors duration-500",
              enDirect || fini ? "bg-papier" : "border-transparent",
              (enDirect || fini) && (decision ? TON_STATUT[statut].onglet : "border-vermilion"),
            )}
          >
            <Orbe etat={etatOrbe} niveau={niveau} className="text-[46px]" />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p role="status" className="etiquette flex items-center gap-2.5">
                {ecoute ? (
                  <span className="text-vermilion-texte">PROME is listening</span>
                ) : calcul ? (
                  <span className="text-vermilion-texte">PROME is choosing</span>
                ) : decision ? (
                  <span className={TON_STATUT[statut].mot}>
                    {statut === "en_attente" ? "To decide" : LIBELLE_STATUT[statut]}
                  </span>
                ) : fini ? (
                  <span className="text-vermilion-texte">A question to ask</span>
                ) : (
                  <span className="text-secondaire">Waiting for a call</span>
                )}
              </p>
              <p className="truncate text-[16px] font-semibold">
                {client ? client.nom : enDirect || fini ? "Customer to recognise" : "Ready to listen"}
              </p>
              <p className="line-clamp-2 text-[13px] leading-snug text-secondaire">
                {panne || "PROME recognises the customer and the machine during the call."}
              </p>
            </div>
          </div>

          {/* One action at a time: pick up, then hang up. Always at the same place. */}
          <div className="flex flex-col gap-1.5 px-5 pt-3 pb-4">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
              <button
                type="button"
                onClick={ecoute ? a.raccrocher : () => commencer(a.decrocher)}
                disabled={calcul}
                className={cn(
                  "inline-flex min-h-12 items-center gap-2.5 rounded-xl px-4 text-[16px] font-semibold transition-[transform,opacity] duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40",
                  ecoute ? "bg-vermilion-texte text-white" : "bg-ink text-frost",
                )}
              >
                {ecoute ? (
                  <PhoneOff aria-hidden className="size-[18px]" />
                ) : (
                  <Phone aria-hidden className="size-[18px]" />
                )}
                {ecoute ? "Hang up" : "Pick up"}
              </button>
              {fini || erreur ? (
                <button
                  type="button"
                  onClick={() => commencer(a.recommencer)}
                  className="inline-flex min-h-11 items-center px-3 text-[15px] font-semibold text-secondaire underline decoration-1 underline-offset-[6px]"
                >
                  Clear
                </button>
              ) : null}
            </div>
            {a.ecoute === "navigateur" ? (
              <p className="text-[12px] leading-snug text-secondaire">
                The voice goes through the browser&apos;s service (Google in Chrome).
              </p>
            ) : a.ecoute === "mac" ? (
              <p className="text-[12px] leading-snug text-secondaire">
                The voice is written by the team&apos;s Mac. It goes nowhere else.
              </p>
            ) : null}
            {a.moteurDetail ? (
              <p className="text-[12px] leading-snug text-secondaire">
                Call read by: {LECTEUR[a.moteurDetail]}
              </p>
            ) : null}
            {erreur ? (
              <p role="alert" className="border-l-[3px] border-reject pl-3 text-[14px] leading-snug">
                {en(erreur.message)}
              </p>
            ) : null}
            {a.arretMessage ? (
              <p role="status" className="text-[13px] leading-snug text-secondaire">
                {en(a.arretMessage)}
              </p>
            ) : null}
          </div>

          {/* Running text, never chat bubbles. Each word lands in vermilion, then settles. */}
          {enDirect || mots.length > 0 ? (
            <div aria-live="polite" className="border-t border-trait px-5 py-3">
              <h2 className="mb-1.5 flex items-center gap-2.5 text-[12.5px] font-medium text-secondaire">
                What the customer says
                <Ondes
                  actif={ecoute}
                  niveau={niveau}
                  className={cn(
                    "text-[13px] transition-opacity duration-300",
                    ecoute ? "text-vermilion opacity-100" : "opacity-0",
                  )}
                />
              </h2>
              <p className={cn("text-[14.5px] leading-snug", mots.length === 0 && "text-secondaire")}>
                {mots.length === 0
                  ? "Speak: the text appears here."
                  : mots.map((m, i) => (
                      <span key={i} className={ecoute ? "mot" : undefined}>
                        {m}{" "}
                      </span>
                    ))}
              </p>
              {mots.length > 0 ? (
                <p lang="en" className="mt-1 text-[12px] leading-snug text-secondaire">
                  The customer speaks French. PROME reads it as heard.
                </p>
              ) : null}
              {a.incomplet ? (
                <p className="mt-1.5 text-[13px] text-secondaire">A few words may be missing.</p>
              ) : null}
              {appel?.refus?.map((r) => (
                <p key={`${r.champ}-${r.propose}`} className="mt-2 text-[13px] leading-snug text-secondaire">
                  Set aside by PROME: &quot;{r.propose}&quot;. {en(r.raison)}
                </p>
              ))}
            </div>
          ) : null}

          {fini && fiche?.symptome ? (
            <div className="entre border-t border-trait px-5 py-3">
              <h2 className="mb-2 text-[12.5px] font-medium text-secondaire">
                Note · suggested severity {appel.gravite.niveau}
              </h2>
              <ul className="flex flex-col gap-1.5">
                {appel.gravite.raisons.map((r) => (
                  <li key={r} className="border-l-[3px] border-vermilion pl-3 text-[14px] leading-snug font-medium">
                    {en(r)}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {decision && client ? (
            <figure
              className="entre mt-auto flex flex-col gap-1 border-t border-trait px-5 py-3 max-lg:hidden"
              style={{ "--i": 2 } as CSSProperties}
            >
              <Image
                src="/brand/photos/cuisine-client.webp"
                alt="Professional kitchen (example image, generated by AI)"
                width={960}
                height={720}
                sizes="(min-width: 80rem) 280px, 90vw"
                className="aspect-[16/7] w-full rounded-lg object-cover"
              />
              <figcaption className="text-[12px] leading-snug text-secondaire">
                {client.nom}, {client.ville}. Example photo and portraits, generated by AI.
              </figcaption>
            </figure>
          ) : null}

          {/* The way in without a microphone: typed, or one of the two example calls.
              Once a call is done, "Effacer" brings it back. */}
          {!enDirect && !fini ? (
            <div className="mt-auto flex flex-col gap-3 border-t border-trait px-5 py-4">
              <form onSubmit={ecrire} className="flex flex-col gap-1.5">
                <label htmlFor={champId} className="text-[12.5px] font-medium text-secondaire">
                  No microphone: type what the customer says
                </label>
                <textarea
                  id={champId}
                  key={numero}
                  name="appel"
                  rows={2}
                  maxLength={2000}
                  className="w-full rounded-lg border border-input bg-transparent p-2.5 text-[15px] leading-snug"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-11 items-center gap-2 self-start rounded-xl border-[1.5px] border-texte px-4 text-[15px] font-semibold transition-transform duration-150 active:scale-[0.97]"
                >
                  Send to PROME
                </button>
              </form>
              <div className="flex flex-col">
                <p className="text-[12.5px] font-medium text-secondaire">Sample calls, read for real</p>
                {EXEMPLES.map((e) => (
                  <button
                    key={e.nom}
                    type="button"
                    onClick={() => commencer(() => a.envoyerTexte(e.texte))}
                    className="inline-flex min-h-11 items-center gap-2 text-left text-[14.5px] font-medium underline decoration-trait decoration-1 underline-offset-[6px] transition-colors duration-150 hover:decoration-texte"
                  >
                    {e.nom}
                    <ArrowRight aria-hidden className="size-4 text-secondaire" />
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </section>

        <section
          aria-label="Decision"
          className="grid content-start gap-x-8 gap-y-8 px-5 py-6 md:px-8 lg:min-h-0 lg:overflow-y-auto xl:grid-cols-[minmax(0,1fr)_minmax(0,18rem)] xl:grid-rows-[minmax(0,1fr)] xl:content-stretch xl:overflow-hidden xl:py-0"
        >
          <div className="@container flex min-w-0 flex-col gap-6 xl:min-h-0 xl:overflow-y-auto xl:py-6">
            {vue === "vide" ? (
              <Vide
                titre="No decision yet"
                detail="It builds up during the call: the machine, its history, the part, the technician."
              />
            ) : null}

            {vue === "direct" ? (
              <div className="flex flex-col items-start gap-5">
                {question ? (
                  <QuestionAPoser question={question} />
                ) : (
                  <div role="status" className="flex flex-wrap items-center gap-x-6 gap-y-3">
                    <Orbe
                      etat={etatOrbe}
                      niveau={niveau}
                      className="orbe-vedette m-[0.08em] text-[clamp(140px,30cqi,220px)]"
                    />
                    <div className="flex flex-col gap-1.5">
                      <h2 className="titre text-[clamp(28px,6cqi,44px)]">
                        {ecoute ? "PROME is listening" : "PROME is choosing"}
                      </h2>
                      <p className="max-w-[30ch] text-[15px] leading-snug text-secondaire">
                        {ecoute
                          ? "It fills in the form while the customer speaks."
                          : "It compares the likely parts and the technicians."}
                      </p>
                    </div>
                  </div>
                )}
                <FicheVivante appel={appel} />
              </div>
            ) : null}

            {vue === "question" && question ? (
              <>
                <QuestionAPoser
                  question={question}
                  onRepondre={(reponse) =>
                    // A sentence of its own: glued to the last word, "glace" and "à Nanterre" read as a brand.
                    commencer(() => a.envoyerTexte(`${texte.replace(/[\s.]+$/, "")}. Réponse : ${reponse}`))
                  }
                />
                <FicheVivante appel={appel} />
              </>
            ) : null}

            {vue === "carte" && decision ? (
              <DecisionCard
                key={numero}
                compact
                decision={decision}
                onDecide={decider}
                choix={
                  option ? (
                    <ChoixTechnicien
                      options={options}
                      choisie={option}
                      onChoisir={setChoix}
                      fige={statut !== "en_attente"}
                    />
                  ) : null
                }
              />
            ) : null}

            {vue === "rien" ? (
              <Vide
                titre="Nobody to suggest"
                detail={
                  propositions?.raison
                    ? en(propositions.raison)
                    : "The suggestions did not arrive. The form stays on the left."
                }
              />
            ) : null}

            {/* The file of the visit leaves with the click on "Accepter", not before. */}
            {vue === "carte" && statut === "acceptee" && option ? (
              <div role="status" className="entre -mt-2 flex flex-col items-start gap-1">
                {a.dossierEnCours ? (
                  <p className="text-[15px] text-secondaire">The file is being prepared.</p>
                ) : a.dossier ? (
                  <p className="text-[15px]">
                    The file is on {a.dossier.technicien?.prenom ?? option.techniciens[0].prenom}&apos;s phone.
                  </p>
                ) : a.erreurDossier ? (
                  <p className="max-w-[60ch] text-[14px] text-secondaire">{en(a.erreurDossier.message)}</p>
                ) : null}
                {a.lien ? (
                  <Link
                    href={a.lien}
                    className="inline-flex min-h-12 items-center gap-3 rounded-xl bg-ink pr-4 pl-5 text-[16px] font-semibold text-frost transition-transform duration-150 active:scale-[0.97]"
                  >
                    See {option.techniciens[0].prenom}&apos;s page
                    <ArrowRight aria-hidden className="size-5" />
                  </Link>
                ) : null}
              </div>
            ) : null}

            {/* The pieces and the breakdowns heard elsewhere: one click away, so the decision holds on one screen. */}
            {vue === "carte" && (pieces || semblables.length > 0) ? (
              <div className="flex flex-col border-t border-trait">
                <button
                  type="button"
                  aria-expanded={plus}
                  aria-controls={plusId}
                  onClick={() => setPlus((p) => !p)}
                  className="inline-flex min-h-11 items-center gap-2 self-start text-[14px] font-semibold"
                >
                  {[pieces ? "Likely parts" : null, semblables.length > 0 ? "similar breakdowns" : null]
                    .filter(Boolean)
                    .join(" and ")}
                  <ChevronDown
                    aria-hidden
                    className={cn("size-4 transition-transform duration-300", plus && "rotate-180")}
                  />
                </button>
                <div id={plusId} className="pliant" data-ouvert={plus}>
                  <div inert={!plus} className="flex flex-col gap-6 pt-2">
                    {pieces ? (
                      <PiecesProbables
                        key={`pieces-${numero}`}
                        pieces={propositions.pieces}
                        fiche={fiche}
                        lecon={propositions.leconsAppliquees.some(
                          (l) => l.appliquee && l.id === PIECES_PROBABLES.lecon,
                        )}
                      />
                    ) : null}

                    {semblables.length > 0 ? (
                      <section aria-label="Similar breakdowns" className="flex flex-col gap-2">
                        <h3 className="text-[14px] font-semibold">Already heard from other customers</h3>
                        <ul className="flex flex-col">
                          {semblables.map((s) => (
                            <li
                              key={s.visite}
                              title={`Source: visit ${s.visite}`}
                              className="flex flex-col gap-0.5 border-t border-trait py-2.5"
                            >
                              <span lang="fr" className="text-[15px] leading-snug font-medium">
                                &quot;{s.motsDuClient}&quot;
                              </span>
                              <span className="text-[13px] leading-snug text-secondaire">
                                {jourFr(s.date)} · {en(s.machine.type)} {s.machine.marque} · fixed with: {en(s.piece.libelle)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </section>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          <Cheminement
            pas={pasDeLAppel(appel, propositions)}
            enCours={enDirect}
            bilan={
              fini
                ? [
                    bilanDeLAppel(appel, propositions),
                    a.dureeMs !== null ? `Answer shown in ${secondes(a.dureeMs)}, network included.` : null,
                  ]
                    .filter(Boolean)
                    .join(" ")
                : undefined
            }
            className="xl:min-h-0 xl:overflow-y-auto xl:border-l xl:border-trait xl:py-6 xl:pl-6"
          />
        </section>
      </div>
    </div>
  );
}
