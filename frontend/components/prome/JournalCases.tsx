"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { AnimationEvent, CSSProperties } from "react";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Chiffre } from "@/components/prome/Chiffre";
import { Picto } from "@/components/prome/Embleme";
import { milliers } from "@/components/prome/depuis-api";
import type { LeconJournal } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import styles from "./JournalAnimations.module.css";
import type { JournalPrepare } from "./JournalDonnees";
import { GraphiqueAvantApres, GraphiqueCourbe, GraphiqueEcarts, GraphiqueMini } from "./JournalGraphiques";
import type { Ecart } from "./JournalGraphiques";
import {
  Motifs,
  SansAvec,
  Trimestres,
  VERDICT,
  couleurEcart,
  ecartRegle,
  nombre,
  pictoRegle,
  points,
  pourcent,
  sourceRegle,
  surtitreJournal,
  titreJournal,
  tonRegle,
  trimestreFr,
} from "./JournalOutils";

const LIEN =
  "group inline-flex min-h-11 cursor-pointer items-center gap-2 text-[14px] font-medium underline-offset-4 hover:underline";

type Ouvert = { genre: "regle"; index: number } | { genre: "courbe" } | { genre: "essais" };

function cle(o: Ouvert): string {
  return o.genre === "regle" ? `r${o.index}` : o.genre;
}

/** Kept rules first, the largest gap first; the others keep the engine's order. */
function ordonner(lecons: LeconJournal[]): LeconJournal[] {
  const gardees = lecons
    .filter((l) => l.statut === "gardee")
    .sort((a, b) => (ecartRegle(b) ?? 0) - (ecartRegle(a) ?? 0));
  return [...gardees, ...lecons.filter((l) => l.statut !== "gardee")];
}

/**
 * The night log as six cases. A case is one large figure, a pictogram and one
 * line. A click grows the case into the whole area, with its chart first and
 * the reasons after, in small type. The curve and the ideas tried open the same way.
 */
export function JournalCases({ j }: { j: JournalPrepare }) {
  const lecons = useMemo(() => ordonner(j.lecons), [j.lecons]);
  const [ouvert, setOuvert] = useState<Ouvert | null>(null);
  const [fermant, setFermant] = useState(false);
  const [depart, setDepart] = useState<string | undefined>(undefined);
  const zone = useRef<HTMLDivElement>(null);
  const fermerBouton = useRef<HTMLButtonElement>(null);
  const racine = useRef<HTMLDivElement>(null);
  const retour = useRef<string | null>(null);
  const dernier = j.courbe[j.courbe.length - 1];

  /** The button that opened a panel, found by its data attribute. */
  function declencheur(k: string): HTMLButtonElement | null {
    return racine.current?.querySelector<HTMLButtonElement>(`[data-ouvre="${k}"]`) ?? null;
  }

  /** The rectangle of a trigger, as a clip of the open panel. */
  function departDe(o: Ouvert): string | undefined {
    const el = declencheur(cle(o));
    const z = zone.current;
    if (!el || !z) return undefined;
    const r = el.getBoundingClientRect();
    const large = window.matchMedia("(min-width: 1024px)").matches;
    const ref = large
      ? z.getBoundingClientRect()
      : { top: 0, left: 0, right: window.innerWidth, bottom: window.innerHeight };
    const p = (v: number) => `${Math.max(0, Math.round(v))}px`;
    return `inset(${p(r.top - ref.top)} ${p(ref.right - r.right)} ${p(ref.bottom - r.bottom)} ${p(r.left - ref.left)})`;
  }

  function ouvrir(o: Ouvert) {
    setDepart(departDe(o));
    retour.current = cle(o);
    setFermant(false);
    setOuvert(o);
  }

  function aller(index: number) {
    const o: Ouvert = { genre: "regle", index };
    setDepart(departDe(o));
    retour.current = cle(o);
    setOuvert(o);
  }

  function fermer() {
    setFermant(true);
  }

  function finAnimation(e: AnimationEvent<HTMLElement>) {
    if (e.target !== e.currentTarget || !fermant) return;
    setFermant(false);
    setOuvert(null);
  }

  // Escape closes, like the button.
  useEffect(() => {
    if (ouvert === null || fermant) return;
    const touche = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFermant(true);
    };
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [ouvert, fermant]);

  // Focus goes into the panel when it opens, and back to its case when it closes.
  const ouvertCle = ouvert === null ? null : cle(ouvert);
  useEffect(() => {
    if (ouvertCle !== null) {
      fermerBouton.current?.focus({ preventScroll: true });
      return;
    }
    if (retour.current) {
      racine.current
        ?.querySelector<HTMLButtonElement>(`[data-ouvre="${retour.current}"]`)
        ?.focus({ preventScroll: true });
      retour.current = null;
    }
  }, [ouvertCle]);

  const essais: Ecart[] = j.recherche.idees.map((i, k) => ({
    id: `${i.tour}-${i.id}`,
    libelle: `${i.texte}${i.retenue ? ". Retenue." : ""}`,
    valeur: i.ecart,
    retenue: i.retenue,
    avant:
      k > 0 && j.recherche.idees[k - 1].tour !== i.tour
        ? `Tour ${i.tour} : les autres idées, essayées de nouveau avec l'idée retenue`
        : undefined,
  }));

  const lecon = ouvert?.genre === "regle" ? lecons[ouvert.index] : null;

  return (
    <div ref={racine} className="flex flex-col lg:h-[calc(100dvh-4rem)] lg:min-h-[520px]">
      <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-2 border-b border-trait px-5 pt-4 pb-3 md:px-8">
        <div className="flex flex-col gap-1">
          <p className="etiquette text-secondaire">{surtitreJournal(j)}</p>
          <h2 className="titre text-[34px] leading-none">{titreJournal(j)}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-1">
          {dernier ? (
            <button
              data-ouvre="courbe"
              type="button"
              aria-haspopup="dialog"
              className={LIEN}
              onClick={() => ouvrir({ genre: "courbe" })}
              title={`Source : ${milliers(dernier.nbCas)} pannes, ${trimestreFr(dernier.trimestre)}, ${j.moteur}`}
            >
              <Picto id="historique" className="text-[20px]" />
              <span className="text-secondaire">Courbe, {trimestreFr(dernier.trimestre)} :</span>
              {dernier.top3AvecLecons === null ? null : (
                <span className="font-semibold text-keep-texte tabular-nums">
                  {pourcent(dernier.top3AvecLecons)} avec
                </span>
              )}
              <span className="text-secondaire tabular-nums">{pourcent(dernier.top3)} sans</span>
              <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          ) : null}
          <button
            data-ouvre="essais"
            type="button"
            aria-haspopup="dialog"
            className={LIEN}
            onClick={() => ouvrir({ genre: "essais" })}
            title={`Source : ${j.moteur}`}
          >
            <Picto id="onde" className="text-[20px]" />
            <span>{j.recherche.nbEssais} idées essayées seul</span>
            <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </header>

      <div ref={zone} className="relative flex-1 lg:min-h-0">
        <ul
          inert={ouvert !== null}
          aria-label="Règles testées sur deux ans"
          className="grid h-full md:grid-cols-2 lg:grid-cols-4 lg:grid-rows-2"
        >
          {lecons.map((l, i) => {
            const verdict = VERDICT[l.statut];
            const ecart = ecartRegle(l);
            const gardee = l.statut === "gardee";
            const tete = i === 0 && gardee;
            return (
              <li
                key={l.id}
                className={cn(
                  "entre min-h-0 border-b border-trait md:border-r",
                  gardee && "md:col-span-2",
                )}
                style={{ "--i": i } as CSSProperties}
              >
                <button
                  data-ouvre={`r${i}`}
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => ouvrir({ genre: "regle", index: i })}
                  className={cn(
                    "group flex h-full w-full cursor-pointer flex-col gap-2 overflow-hidden px-5 py-5 text-left transition-colors duration-200 hover:bg-papier md:px-7 lg:py-[clamp(14px,2.6vh,26px)]",
                    tete && "bg-papier/60",
                  )}
                >
                  <span className="flex items-center justify-between gap-4">
                    <span className="flex items-center gap-2.5">
                      <Picto
                        id={pictoRegle(l)}
                        className={cn(tete ? "text-[26px]" : "text-[22px]", gardee && "text-keep-texte")}
                      />
                      <span className={cn("etiquette", verdict.texte)}>{verdict.mot}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-[13px] text-secondaire opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                      Ouvrir
                      <ArrowRight aria-hidden className="size-3.5" />
                    </span>
                  </span>
                  <span
                    className={cn(
                      "titre leading-[0.92] tabular-nums",
                      couleurEcart(l),
                      tete
                        ? "text-[clamp(64px,12vh,116px)]"
                        : gardee
                          ? "text-[clamp(52px,8.6vh,80px)]"
                          : "text-[clamp(40px,6.4vh,56px)]",
                    )}
                    title={ecart === null ? undefined : `Source : ${sourceRegle(l, j.calculeLe)}`}
                  >
                    {ecart === null ? "Sans mesure" : points(ecart)}
                  </span>
                  <span
                    className={cn(
                      "line-clamp-3 max-w-[44ch] leading-snug",
                      tete ? "text-[17px] font-medium" : "text-[15px]",
                    )}
                  >
                    {l.texte}
                  </span>
                  {l.avant === null || l.apres === null ? null : (
                    <span className="mt-auto block w-full max-w-[420px] pt-2">
                      <GraphiqueMini
                        avant={l.avant}
                        apres={l.apres}
                        ton={tonRegle(l)}
                        source={sourceRegle(l, j.calculeLe)}
                      />
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        {ouvert === null ? null : (
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="journal-ouvert-titre"
            onAnimationEnd={finAnimation}
            className={cn(
              "z-[60] overflow-y-auto overscroll-contain bg-white max-lg:fixed max-lg:inset-0 lg:absolute lg:inset-0 lg:z-20",
              fermant ? styles.ferme : styles.ouvre,
            )}
            style={{ "--depart": depart } as CSSProperties}
          >
            <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-trait bg-white px-5 md:px-8">
              <button ref={fermerBouton} type="button" className={LIEN} onClick={fermer}>
                <ArrowLeft aria-hidden className="size-4" />
                {ouvert.genre === "regle" ? `Les ${lecons.length} règles` : "Retour au journal"}
              </button>
              {ouvert.genre === "regle" ? (
                <span className="flex items-center gap-1">
                  <span className="pr-2 text-[13px] text-secondaire tabular-nums">
                    {ouvert.index + 1} sur {lecons.length}
                  </span>
                  <button
                    type="button"
                    aria-label="Règle précédente"
                    disabled={ouvert.index === 0}
                    onClick={() => aller(ouvert.index - 1)}
                    className="grid size-11 cursor-pointer place-items-center disabled:cursor-default disabled:opacity-30"
                  >
                    <ChevronLeft aria-hidden className="size-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Règle suivante"
                    disabled={ouvert.index === lecons.length - 1}
                    onClick={() => aller(ouvert.index + 1)}
                    className="grid size-11 cursor-pointer place-items-center disabled:cursor-default disabled:opacity-30"
                  >
                    <ChevronRight aria-hidden className="size-5" />
                  </button>
                </span>
              ) : (
                <span className="text-[13px] text-secondaire">Échap pour fermer</span>
              )}
            </div>

            {lecon !== null ? (
              <Regle key={lecon.id} lecon={lecon} calculeLe={j.calculeLe} />
            ) : ouvert.genre === "courbe" ? (
              <div className="grid gap-x-12 gap-y-6 px-5 py-5 md:px-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
                <div className="entre flex flex-col gap-3">
                  <div className="flex items-center gap-2.5">
                    <Picto id="historique" className="text-[24px] text-keep-texte" />
                    <h2 id="journal-ouvert-titre" className="titre text-[28px]">
                      Courbe d&apos;apprentissage
                    </h2>
                  </div>
                  <p className="etiquette text-secondaire">
                    Pannes dont la pièce posée était dans les 3 pièces probables
                  </p>
                  <GraphiqueCourbe
                    points={j.courbe}
                    resume={j.resume}
                    source={j.moteur}
                    className="lg:max-w-[clamp(360px,calc((100dvh-500px)*1.3),600px)]"
                  />
                </div>
                <aside
                  className="entre flex flex-col gap-3 lg:border-l lg:border-trait lg:pl-8"
                  style={{ "--i": 2 } as CSSProperties}
                >
                  <p className="text-[13px] leading-normal text-secondaire">
                    PROME apprend ses leçons sur la première année : elles comptent à partir de la
                    deuxième.
                  </p>
                  <Trimestres points={j.courbe} />
                </aside>
              </div>
            ) : (
              <div className="grid gap-x-12 gap-y-6 px-5 py-5 md:px-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
                <div className="entre flex flex-col gap-3">
                  <div className="flex items-center gap-2.5">
                    <Picto id="onde" className="text-[24px] text-keep-texte" />
                    <h2 id="journal-ouvert-titre" className="titre text-[28px]">
                      Ce que PROME a cherché seul
                    </h2>
                  </div>
                  <p className="etiquette text-secondaire">
                    {j.recherche.nbEssais} essais, écart de chaque idée sur la première année
                  </p>
                  <GraphiqueEcarts series={essais} source={j.moteur} />
                </div>
                <aside
                  className="entre flex flex-col gap-3 lg:border-l lg:border-trait lg:pl-8"
                  style={{ "--i": 2 } as CSSProperties}
                >
                  <p className="max-w-[44ch] text-[16px] leading-snug font-medium">
                    {j.recherche.phrase}
                  </p>
                  <p className="text-[13px] leading-normal text-secondaire">
                    Appris sur {milliers(j.recherche.casAppris)} pannes, comparé sur{" "}
                    {milliers(j.recherche.casCompares)}. Barre à passer :{" "}
                    {nombre(j.recherche.barre, 1)} fois l&apos;incertitude, pour{" "}
                    {j.recherche.nbEssais} essais.
                  </p>
                  <p className="text-[13px] leading-normal text-secondaire">
                    Écarts mesurés sur la première année. Seule l&apos;idée retenue passe l&apos;examen
                    de la deuxième.
                  </p>
                </aside>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

/** One rule, opened: its chart first, then the reasons in small type. */
function Regle({ lecon, calculeLe }: { lecon: LeconJournal; calculeLe: string }) {
  const verdict = VERDICT[lecon.statut];
  const ecart = ecartRegle(lecon);
  const source = sourceRegle(lecon, calculeLe);
  return (
    <div className="grid gap-x-12 gap-y-6 px-5 py-5 md:px-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
      <div className="entre flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-2">
          <div className="flex max-w-[34ch] flex-col gap-2">
            <p className="flex items-center gap-2.5">
              <Picto
                id={pictoRegle(lecon)}
                className={cn("text-[24px]", lecon.statut === "gardee" && "text-keep-texte")}
              />
              <span className={cn("etiquette", verdict.texte)}>{verdict.mot}</span>
            </p>
            <h2 id="journal-ouvert-titre" className="text-[24px] leading-tight font-semibold">
              {lecon.texte}
            </h2>
          </div>
          {ecart === null ? null : (
            <div
              className={couleurEcart(lecon)}
              style={{ "--taille-chiffre": "clamp(56px, 9vh, 88px)" } as CSSProperties}
            >
              <Chiffre cle valeur={points(ecart)} source={source} className="no-underline" />
            </div>
          )}
        </div>
        {lecon.avant === null || lecon.apres === null ? (
          <p className="text-[15px] text-secondaire">Pas de mesure pour cette règle.</p>
        ) : (
          <GraphiqueAvantApres
            avant={lecon.avant}
            apres={lecon.apres}
            ton={tonRegle(lecon)}
            source={source}
          />
        )}
        <SansAvec lecon={lecon} calculeLe={calculeLe} />
      </div>
      <aside
        className="entre flex flex-col gap-2 lg:border-l lg:border-trait lg:pl-8"
        style={{ "--i": 2 } as CSSProperties}
      >
        <p className="etiquette text-secondaire">Pourquoi ce verdict</p>
        <Motifs lecon={lecon} className="text-[13px]" />
      </aside>
    </div>
  );
}
