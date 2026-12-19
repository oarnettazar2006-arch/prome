"use client";

import { useEffect, useRef, useState } from "react";
import { Picto } from "./Embleme";
import { Ondes } from "./Orbe";
import {
  BOUTON_PRINCIPAL,
  DICTEE_EXEMPLE,
  GROUPES,
  MATERIEL_A_PRENDRE,
  MATERIEL_DICTE_EXEMPLE,
  QUESTIONS,
  TOUT_LE_MATERIEL,
  brief,
  mouvementReduit,
  parGroupe,
  vibrer,
  type Materiel,
} from "./TechnicienDonnees";
import styles from "./TechnicienScene.module.css";

/** About seven words a second: a brisk demo pace, still readable. */
const PAR_MOT = 140;
/** How long the waves listen before the first word comes. */
const ECOUTE = 450;
/** A short breath after the last word of an answer. */
const FIN = 250;
/** How long PROME's follow-up shows before the detail comes. */
const RELANCE = 900;
/** The green stays a moment before the next question opens and plays. */
const PAUSE = 450;

type Phase = "attente" | "ecoute" | "dicte" | "relance" | "valide";

/** A tick drawn in one stroke. */
function Coche({ className = "size-5 text-keep" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className={`shrink-0 ${className} ${styles.coche}`}>
      <path
        d="M4 10.5l4 4 8-9"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Words of an answer, the last ones heard coming in vermilion then ink. */
function Mots({ texte, n }: { texte: string; n: number }) {
  const mots = texte.split(" ");
  return (
    <>
      {mots.slice(0, n).map((m, k) => (
        <span key={k} className="mot">
          {m}{" "}
        </span>
      ))}
    </>
  );
}

/** One line of the checklist: 56 px, a clear green box once ticked. */
function Case({
  materiel,
  coche,
  onBasculer,
}: {
  materiel: Materiel;
  coche: boolean;
  onBasculer: () => void;
}) {
  return (
    <li className={materiel.prevu ? "" : "entre"}>
      <button
        type="button"
        role="checkbox"
        aria-checked={coche}
        onClick={onBasculer}
        className="flex min-h-14 w-full items-center gap-3 border-t border-trait pl-[30px] text-left"
      >
        <span className="flex min-w-0 flex-1 flex-col">
          <span className={`truncate text-[15px] leading-tight ${coche ? "font-semibold" : ""}`}>
            {materiel.nom}
          </span>
          {materiel.prevu ? null : <span className="etiquette text-secondaire">Taken on top</span>}
        </span>
        <span
          aria-hidden
          className={`grid size-6 shrink-0 place-items-center rounded-[5px] border-2 transition-colors duration-200 ${
            coche ? "border-keep bg-keep" : "border-trait"
          }`}
        >
          {coche ? <Coche key="c" className="size-4 text-white" /> : null}
        </span>
      </button>
    </li>
  );
}

/** The head of a group of material: its pictogram of the bank, then its name. */
function TeteGroupe({ picto, nom }: { picto: Materiel["picto"]; nom: string }) {
  return (
    <li className="etiquette flex min-h-7 items-center gap-2 border-t border-trait pt-1 text-ink">
      <Picto id={picto} className="shrink-0 text-[22px]" />
      {nom}
    </li>
  );
}

type Props = {
  /** Called by the big button once the three answers are green, with the material ticked. */
  onValider?: (materiel: string[]) => void;
  /** A still copy for a thumbnail: the three answers already given. */
  fige?: boolean;
};

/**
 * The dictated report, "Three questions": the cause, the material used, the result.
 * One press starts it. The words come as they are said, PROME asks for more when an
 * answer is too short, the question turns green and the next one plays on its own.
 * The material is a checklist by group: the parts proposed at the verdict, ticked
 * when their word is heard, then what was taken on top. Every box stays touchable.
 * Here the dictation is played, the mic stays shut.
 */
export function TechnicienCompteRendu({ onValider, fige = false }: Props) {
  const [etape, setEtape] = useState(fige ? QUESTIONS.length : 0);
  const [prise, setPrise] = useState(0);
  const [phase, setPhase] = useState<Phase>("attente");
  const [mots, setMots] = useState(0);
  const [coches, setCoches] = useState<string[]>(fige ? MATERIEL_DICTE_EXEMPLE : []);
  const [ajouts, setAjouts] = useState<string[]>(
    fige ? MATERIEL_DICTE_EXEMPLE.filter((id) => !MATERIEL_A_PRENDRE.some((m) => m.materiel.id === id)) : [],
  );
  const minuteries = useRef<number[]>([]);

  useEffect(() => {
    const liste = minuteries.current;
    return () => liste.forEach((t) => window.clearTimeout(t));
  }, []);

  function plus_tard(fn: () => void, ms: number) {
    minuteries.current.push(window.setTimeout(fn, ms));
  }

  const fini = etape >= QUESTIONS.length;
  const question = fini ? null : QUESTIONS[etape];

  /** Ticks an item heard in the dictation; something taken on top joins the list. */
  function cocher(id: string) {
    vibrer(6);
    setCoches((c) => (c.includes(id) ? c : [...c, id]));
    if (!MATERIEL_A_PRENDRE.some((m) => m.materiel.id === id)) {
      setAjouts((a) => (a.includes(id) ? a : [...a, id]));
    }
  }

  function basculer(id: string) {
    vibrer(6);
    setCoches((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  }

  /** The answer just heard is over: a follow-up then the detail, or green then the next question. */
  function finDePrise(q: number, p: number) {
    const qu = QUESTIONS[q];
    if (p === 0 && qu.relance && qu.prises.length > 1) {
      setPhase("relance");
      vibrer(8);
      plus_tard(() => dicter(q, 1), RELANCE);
      return;
    }
    setPhase("valide");
    vibrer(10);
    plus_tard(() => {
      setEtape(q + 1);
      setPrise(0);
      setMots(0);
      if (q + 1 < QUESTIONS.length) dicter(q + 1, 0);
      else setPhase("attente");
    }, PAUSE);
  }

  /** Plays answer `p` of question `q`: the waves, then the words one by one. */
  function dicter(q: number, p: number) {
    const qu = QUESTIONS[q];
    const texte = qu.prises[p] ?? "";
    const liste = texte.split(" ");
    const total = liste.length;
    // The word that ticks each item, found in this answer.
    const declencheurs = (qu.coches ?? [])
      .filter((c) => c.prise === p)
      .map((c) => ({
        id: c.materiel,
        k: liste.findIndex((m) => m.toLowerCase().includes(c.mot)) + 1,
      }));
    vibrer(8);
    setPrise(p);
    setMots(0);
    if (mouvementReduit()) {
      setPhase("dicte");
      setMots(total);
      declencheurs.forEach((d) => cocher(d.id));
      plus_tard(() => finDePrise(q, p), 600);
      return;
    }
    setPhase("ecoute");
    plus_tard(() => {
      setPhase("dicte");
      for (let k = 1; k <= total; k++) {
        plus_tard(() => {
          setMots(k);
          declencheurs.filter((d) => d.k === k).forEach((d) => cocher(d.id));
        }, k * PAR_MOT);
      }
      plus_tard(() => finDePrise(q, p), total * PAR_MOT + FIN);
    }, ECOUTE);
  }

  const occupe = !fini && phase !== "attente";
  const libelle = fini ? "Approve the report" : occupe ? "You're speaking…" : question?.bouton;

  const listeMateriel = TOUT_LE_MATERIEL.filter((m) => m.prevu || ajouts.includes(m.id));
  const utilise = TOUT_LE_MATERIEL.filter((m) => coches.includes(m.id));
  const groupes = parGroupe(listeMateriel, (m) => m.groupe);
  const outillage = GROUPES.find((g) => g.id === "outillage")!;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between gap-3 px-5 pt-3">
        <p className="etiquette inline-flex min-h-11 items-center text-secondaire">
          Dictated report · {brief.machine.id}
        </p>
        {/* Three thin strokes: green once answered. */}
        <div
          role="img"
          aria-label={`${Math.min(etape, QUESTIONS.length)} answers out of ${QUESTIONS.length}`}
          className="flex gap-1.5"
        >
          {QUESTIONS.map((q, i) => (
            <span
              key={q.titre}
              className={`h-[3px] w-7 transition-colors duration-300 ${
                i < etape || (i === etape && phase === "valide")
                  ? "bg-keep"
                  : i === etape
                    ? "bg-ink"
                    : "bg-trait"
              }`}
            />
          ))}
        </div>
      </div>

      <ol className="flex min-h-0 flex-1 flex-col gap-3 px-5 pt-1">
        {QUESTIONS.map((q, i) => {
          const valide = i < etape || (i === etape && phase === "valide");
          const ouverte = i === etape && !valide;
          if (valide) {
            return (
              <li key={q.titre} className="entre flex gap-3 border-l-[3px] border-keep py-1 pl-3">
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <p className="flex items-center gap-2">
                    <Coche />
                    <span className="titre text-[20px] text-keep-texte">{q.court}</span>
                    <span className="sr-only">: approved</span>
                  </p>
                  {q.materiel ? (
                    <ul className="flex flex-col gap-0.5">
                      {utilise.length === 0 ? (
                        <li className="text-[14px] text-secondaire">No material ticked</li>
                      ) : (
                        utilise.map((m) => (
                          <li key={m.id} className="flex min-w-0 items-center gap-2 text-[14px] leading-snug">
                            <Picto id={m.picto} className="shrink-0 text-[18px] text-keep-texte" />
                            <span className="truncate">{m.nom}</span>
                            {m.prevu ? null : (
                              <span className="etiquette shrink-0 text-secondaire">on top</span>
                            )}
                          </li>
                        ))
                      )}
                    </ul>
                  ) : (
                    <p className={`${fini ? "line-clamp-2" : "line-clamp-1"} text-[14px] leading-snug`}>
                      {q.prises.join(" ")}
                    </p>
                  )}
                </div>
              </li>
            );
          }
          if (!ouverte) {
            return (
              <li key={q.titre} className="border-t border-trait pt-2">
                <p className="titre text-[20px] text-secondaire">{q.titre}</p>
              </li>
            );
          }
          // The open question: the first answer, the follow-up, then the detail.
          const premiere = prise === 1 || phase === "relance" ? q.prises[0] : null;
          const enCours = q.prises[prise] ?? "";
          const parle = phase === "dicte" && mots < enCours.split(" ").length;
          const relanceVisible = Boolean(q.relance) && (phase === "relance" || prise === 1);
          return (
            <li key={q.titre} className="entre flex flex-col gap-2 pt-1">
              <h2 className={`titre ${q.materiel ? "text-[34px]" : "text-[44px]"}`}>{q.titre}</h2>

              {premiere && !(q.materiel && prise === 1 && phase === "dicte") ? (
                <p className="text-[17px] leading-snug">{premiere}</p>
              ) : null}

              {relanceVisible && !q.materiel ? (
                <p
                  role="status"
                  className="entre border-l-[3px] border-vermilion pl-3 text-[16px] leading-snug font-semibold"
                >
                  <span className="etiquette mb-0.5 block text-vermilion-texte">PROME</span>
                  {q.relance}
                </p>
              ) : null}

              {phase === "ecoute" ? (
                <p className="fondu inline-flex min-h-7 items-center gap-3 text-[15px] text-secondaire">
                  <Ondes actif niveau={0.8} className="text-[26px] text-vermilion" />
                  Example dictation, played
                </p>
              ) : null}

              {phase === "dicte" ? (
                <p aria-live="polite" className="text-[17px] leading-snug">
                  <Mots texte={enCours} n={mots} />
                  {parle ? (
                    <span
                      aria-hidden
                      className={`ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[3px] bg-vermilion ${styles.curseur}`}
                    />
                  ) : null}
                </p>
              ) : null}

              {q.materiel ? (
                <ul className="flex flex-col border-b border-trait">
                  {groupes.map((g) => [
                    <TeteGroupe key={g.id} picto={g.picto} nom={g.nom} />,
                    ...g.items.map((m) => (
                      <Case
                        key={m.id}
                        materiel={m}
                        coche={coches.includes(m.id)}
                        onBasculer={() => basculer(m.id)}
                      />
                    )),
                  ])}
                  {ajouts.length === 0 ? (
                    <>
                      <TeteGroupe picto={outillage.picto} nom={outillage.nom} />
                      <li
                        className={`flex min-h-14 items-center gap-3 border-t border-trait pl-[30px] ${
                          phase === "relance" ? "border-l-[3px] border-l-vermilion" : ""
                        }`}
                      >
                        <span className="flex min-w-0 flex-col">
                          <span className="text-[15px] leading-tight font-semibold">
                            {phase === "relance" ? q.relance : "Other material"}
                          </span>
                          <span className="etiquette text-secondaire">
                            {phase === "relance" ? "PROME asks" : "Say it, it is added here"}
                          </span>
                        </span>
                      </li>
                    </>
                  ) : null}
                </ul>
              ) : null}

              {phase === "attente" && !q.materiel ? (
                <p className="text-[15px] leading-snug text-secondaire">
                  Say it as you would to a colleague.
                </p>
              ) : null}
            </li>
          );
        })}
      </ol>

      <div className="sticky bottom-0 flex flex-col gap-1 bg-fond px-5 pt-3 pb-5">
        <button
          type="button"
          disabled={occupe}
          onClick={() => {
            if (fini) {
              vibrer(14);
              onValider?.(coches);
            } else if (phase === "attente") dicter(etape, 0);
          }}
          className={BOUTON_PRINCIPAL}
        >
          {fini ? null : <Picto id="micro" className="text-[22px]" />}
          {libelle}
        </button>
        <p className="text-center text-[12px] leading-snug text-secondaire">{DICTEE_EXEMPLE}</p>
      </div>
    </div>
  );
}
