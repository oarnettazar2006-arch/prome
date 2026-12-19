// Every chart of the night log lives here, behind plain props, so that one
// chart style can replace the drawing in this file alone.
// Colours: the gain the exam kept is green, a loss is red, everything else is
// pale grey (never ink), so the green reads on its own.
import type { CSSProperties } from "react";
import type { PointCourbe } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { Cannelures } from "./Cannelures";
import { JournalCourbe } from "./JournalCourbe";
import styles from "./JournalAnimations.module.css";

/** What a gap proves: a gain the exam kept, a loss, or nothing. */
export type TonGraphique = "gain" | "perte" | "neutre";

function borne(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function pct(part: number, decimales = 1): string {
  return `${(part * 100).toLocaleString("fr-FR", {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  })}\u00a0%`;
}

function pts(ecart: number): string {
  const v = (Math.abs(ecart) * 100).toLocaleString("fr-FR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  return `${ecart < 0 ? "−" : "+"}${v}\u00a0pt`;
}

const GAIN_CANNELURES: Record<TonGraphique, string> = {
  gain: "[--cannelures-gain:var(--status-keep)]",
  perte: "[--cannelures-gain:var(--status-reject)]",
  neutre: "[--cannelures-gain:var(--text-muted)]",
};

type AvantApres = {
  /** Rate without the rule, 0 to 1. */
  avant: number;
  /** Rate with the rule, 0 to 1. */
  apres: number;
  ton: TonGraphique;
  /** Where the two rates come from, shown on hover. */
  source: string;
};

/** The small chart of a case: the two rates as flutes, the gap in its colour. */
export function GraphiqueMini({ avant, apres, ton, source }: AvantApres) {
  return (
    <span className="block" title={`Source : ${source}`}>
      <Cannelures
        part={apres}
        avant={avant}
        libelle={`${pct(avant, 0)} sans la règle, ${pct(apres, 0)} avec`}
        className={cn("text-steel/60", GAIN_CANNELURES[ton])}
      />
    </span>
  );
}

const SEGMENT: Record<TonGraphique, string> = {
  gain: "bg-keep",
  perte: "border-2 border-dashed border-reject bg-transparent",
  neutre: "bg-steel",
};
const VALEUR: Record<TonGraphique, string> = {
  gain: "text-keep-texte",
  perte: "text-reject-texte",
  neutre: "text-texte",
};

/**
 * The before and after of one rule, on the whole history: two bars on a
 * 0 to 100 % scale. The second bar repeats the first in pale grey, then adds
 * the gap in its colour. A dashed line marks where the first bar stops.
 */
export function GraphiqueAvantApres({
  avant,
  apres,
  ton,
  source,
  libelleAvant = "Sans la règle",
  libelleApres = "Avec la règle",
}: AvantApres & { libelleAvant?: string; libelleApres?: string }) {
  const a = borne(avant);
  const b = borne(apres);
  const bas = Math.min(a, b);
  const haut = Math.max(a, b);
  const pastille = (v: number) =>
    v > 0.86
      ? { right: `${(1 - v) * 100}%`, transform: "translateX(-10px)" }
      : { left: `calc(${v * 100}% + 12px)` };
  return (
    <figure
      className="flex flex-col gap-2"
      title={`Source : ${source}`}
      aria-label={`${libelleAvant} : ${pct(a)}. ${libelleApres} : ${pct(b)}. Écart ${pts(b - a)}.`}
      role="img"
    >
      <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-3 md:grid-cols-[8rem_minmax(0,1fr)] md:gap-x-4">
        <div className="flex flex-col justify-around gap-5 py-1 text-[14px] leading-tight">
          <span className="flex h-[clamp(52px,9.5vh,92px)] items-center text-secondaire">{libelleAvant}</span>
          <span className="flex h-[clamp(52px,9.5vh,92px)] items-center font-semibold">{libelleApres}</span>
        </div>
        <div className="relative mr-16 flex flex-col gap-5 py-1 md:mr-0 [background:linear-gradient(to_right,var(--line)_1px,transparent_1px)_0_0/25%_100%]">
          {/* Without */}
          <div className="relative h-[clamp(52px,9.5vh,92px)]">
            <span
              className={cn("absolute inset-y-0 left-0 bg-steel/35", styles.pousse)}
              style={{ width: `${a * 100}%`, "--i": 0 } as CSSProperties}
            />
            <span
              className="absolute top-1/2 -translate-y-1/2 text-[16px] font-semibold whitespace-nowrap text-secondaire tabular-nums md:text-[20px]"
              style={pastille(a)}
            >
              {pct(a)}
            </span>
          </div>
          {/* With: the same base, then the gap */}
          <div className="relative h-[clamp(52px,9.5vh,92px)]">
            <span
              className={cn("absolute inset-y-0 left-0 bg-steel/35", styles.pousse)}
              style={{ width: `${bas * 100}%`, "--i": 1 } as CSSProperties}
            />
            <span
              className={cn("absolute -inset-y-1.5", SEGMENT[ton], styles.pousse)}
              style={
                {
                  left: `${bas * 100}%`,
                  width: `max(3px, ${(haut - bas) * 100}%)`,
                  "--i": 3,
                } as CSSProperties
              }
            />
            <span
              className={cn(
                "absolute top-1/2 -translate-y-1/2 text-[18px] font-semibold whitespace-nowrap tabular-nums md:text-[26px]",
                VALEUR[ton],
              )}
              style={pastille(haut)}
            >
              {pct(b)}
              <span className="ml-2 text-[14px] font-medium max-md:hidden">{pts(b - a)}</span>
            </span>
          </div>
          {/* Where the first bar stops, across both rows. */}
          <span
            aria-hidden
            className="pointer-events-none absolute -top-1 -bottom-1 border-l border-dashed border-secondaire/60"
            style={{ left: `${a * 100}%` }}
          />
        </div>
      </div>
      <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-3 md:grid-cols-[8rem_minmax(0,1fr)] md:gap-x-4">
        <span />
        <span className="mr-16 flex justify-between text-[12px] text-secondaire tabular-nums md:mr-0">
          <span>0&nbsp;%</span>
          <span>25&nbsp;%</span>
          <span>50&nbsp;%</span>
          <span>75&nbsp;%</span>
          <span>100&nbsp;%</span>
        </span>
      </div>
    </figure>
  );
}

/** The learning curve of the whole: without and with the lessons, quarter by quarter. */
export function GraphiqueCourbe({
  points,
  resume,
  source,
  className,
}: {
  points: PointCourbe[];
  resume: string;
  source: string;
  className?: string;
}) {
  return <JournalCourbe points={points} resume={resume} source={source} className={className} />;
}

export type Ecart = {
  id: string;
  libelle: string;
  /** Gap, 0 to 1, positive or negative. */
  valeur: number;
  /** The one that stands out in green. */
  retenue: boolean;
  /** A heading drawn above this line, when a new group starts. */
  avant?: string;
};

/**
 * Many gaps around zero, one line each: a bar to the right for a gain, to the
 * left for a loss. The kept one is green, the others pale grey.
 */
export function GraphiqueEcarts({ series, source }: { series: Ecart[]; source: string }) {
  const max = Math.max(0.001, ...series.map((s) => Math.abs(s.valeur)));
  return (
    <ul className="flex flex-col text-[13px]" title={`Source : ${source}`}>
      {series.map((s, k) => {
        const largeur = (Math.abs(s.valeur) / max) * 50;
        return (
          <li key={s.id} className="contents">
            {s.avant ? (
              <p className="etiquette border-t border-trait pt-4 pb-1.5 text-texte">{s.avant}</p>
            ) : null}
            <div
              className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_4.5rem] items-center gap-x-4 border-t border-trait py-1"
              aria-label={`${s.libelle} : ${pts(s.valeur)}${s.retenue ? ", retenue" : ""}`}
            >
              <span className={cn("truncate", s.retenue ? "font-semibold" : "text-secondaire")}>
                {s.libelle}
              </span>
              <span className="relative h-4">
                <span aria-hidden className="absolute inset-y-[-3px] left-1/2 border-l border-secondaire/50" />
                <span
                  className={cn(
                    "absolute inset-y-0",
                    s.retenue ? "bg-keep" : "bg-steel/40",
                    styles.pousseCentre,
                  )}
                  style={
                    {
                      width: `${largeur}%`,
                      left: s.valeur >= 0 ? "50%" : `${50 - largeur}%`,
                      transformOrigin: s.valeur >= 0 ? "left center" : "right center",
                      "--i": k,
                    } as CSSProperties
                  }
                />
              </span>
              <span
                className={cn(
                  "text-right whitespace-nowrap tabular-nums",
                  s.retenue ? "font-semibold text-keep-texte" : "text-secondaire",
                )}
              >
                {pts(s.valeur)}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
