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
  return `${(part * 100).toLocaleString("en-GB", {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  })}%`;
}

function pts(ecart: number): string {
  const v = (Math.abs(ecart) * 100).toLocaleString("en-GB", {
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
    <span className="block" title={`Source: ${source}`}>
      <Cannelures
        part={apres}
        avant={avant}
        libelle={`${pct(avant, 0)} without the rule, ${pct(apres, 0)} with it`}
        className={cn("text-steel/60", GAIN_CANNELURES[ton])}
      />
    </span>
  );
}

const VALEUR: Record<TonGraphique, string> = {
  gain: "text-keep-texte",
  perte: "text-reject-texte",
  neutre: "text-texte",
};
const COULEUR: Record<TonGraphique, string> = {
  gain: "var(--status-keep)",
  perte: "var(--status-reject)",
  neutre: "var(--text-muted)",
};

/** The matter of every bar (style A): thin vertical flutes, like the glass of the logo. */
export function flutes(couleur: string, trait = 1, pas = 4): string {
  return `repeating-linear-gradient(90deg, ${couleur} 0 ${trait}px, transparent ${trait}px ${pas}px)`;
}

/**
 * The graduated rule under a chart (style C): a tick every 5 %, a long one and a
 * figure every 25 %. Optional markers: a hollow triangle for "before", a full one
 * for "after".
 */
function Regle({ avant, apres, couleur }: { avant?: number; apres?: number; couleur?: string }) {
  const graduations = Array.from({ length: 21 }, (_, k) => k * 5);
  return (
    <div aria-hidden className="relative h-7">
      <span className="absolute inset-x-0 top-0 border-t border-texte/70" />
      {graduations.map((g) => (
        <span
          key={g}
          className={cn("absolute top-0 border-l", g % 25 === 0 ? "h-2.5 border-texte/70" : "h-1.5 border-secondaire/50")}
          style={{ left: `${g}%` }}
        />
      ))}
      {[0, 25, 50, 75, 100].map((g) => (
        <span
          key={g}
          className={cn("absolute top-3 text-[11px] text-secondaire tabular-nums", g % 50 !== 0 && "max-md:hidden")}
          style={{ left: `${g}%`, transform: g === 0 ? "none" : g === 100 ? "translateX(-100%)" : "translateX(-50%)" }}
        >
          {g}%
        </span>
      ))}
      {avant === undefined ? null : (
        <span
          className={cn("absolute -top-[9px] h-0 w-0 border-x-[5px] border-t-[8px] border-x-transparent border-t-steel", styles.pousse)}
          style={{ left: `calc(${avant * 100}% - 5px)`, "--i": 2 } as CSSProperties}
        />
      )}
      {apres === undefined ? null : (
        <span
          className={cn("absolute -top-[9px] h-0 w-0 border-x-[5px] border-t-[8px] border-x-transparent", styles.pousse)}
          style={{ left: `calc(${apres * 100}% - 5px)`, borderTopColor: couleur, "--i": 4 } as CSSProperties}
        />
      )}
    </div>
  );
}

/**
 * The before and after of one rule, on the whole history: two fluted bars on a
 * 0 to 100 % graduated rule. The second bar repeats the first in pale grey
 * flutes, then adds the gap in denser flutes of its colour. A dashed marker
 * marks where the first bar stops; triangles mark both rates on the rule.
 */
export function GraphiqueAvantApres({
  avant,
  apres,
  ton,
  source,
  libelleAvant = "Without the rule",
  libelleApres = "With the rule",
}: AvantApres & { libelleAvant?: string; libelleApres?: string }) {
  const a = borne(avant);
  const b = borne(apres);
  const bas = Math.min(a, b);
  const haut = Math.max(a, b);
  const pastille = (v: number) =>
    v > 0.86
      ? { right: `${(1 - v) * 100}%`, transform: "translateX(-10px)" }
      : { left: `calc(${v * 100}% + 12px)` };
  const gris = "color-mix(in srgb, var(--surface-steel) 70%, transparent)";
  return (
    <figure
      className="flex flex-col gap-1"
      title={`Source: ${source}`}
      aria-label={`${libelleAvant}: ${pct(a)}. ${libelleApres}: ${pct(b)}. Gap ${pts(b - a)}.`}
      role="img"
    >
      <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-3 md:grid-cols-[8rem_minmax(0,1fr)] md:gap-x-4">
        <div className="flex flex-col justify-around gap-4 py-1 text-[14px] leading-tight">
          <span className="flex h-[clamp(44px,8vh,80px)] items-center text-secondaire">{libelleAvant}</span>
          <span className="flex h-[clamp(44px,8vh,80px)] items-center font-semibold">{libelleApres}</span>
        </div>
        <div className="relative mr-16 flex flex-col gap-4 py-1 md:mr-0">
          {/* Without */}
          <div className="relative h-[clamp(44px,8vh,80px)]">
            <span
              className={cn("absolute inset-y-0 left-0", styles.pousse)}
              style={{ width: `${a * 100}%`, background: flutes(gris), "--i": 0 } as CSSProperties}
            />
            <span
              className="absolute top-1/2 -translate-y-1/2 text-[16px] font-semibold whitespace-nowrap text-secondaire tabular-nums md:text-[20px]"
              style={pastille(a)}
            >
              {pct(a)}
            </span>
          </div>
          {/* With: the same base, then the gap in denser flutes of its colour */}
          <div className="relative h-[clamp(44px,8vh,80px)]">
            <span
              className={cn("absolute inset-y-0 left-0", styles.pousse)}
              style={{ width: `${bas * 100}%`, background: flutes(gris), "--i": 1 } as CSSProperties}
            />
            <span
              className={cn("absolute -inset-y-1.5", styles.pousse)}
              style={
                {
                  left: `${bas * 100}%`,
                  width: `max(3px, ${(haut - bas) * 100}%)`,
                  background: ton === "perte" ? "transparent" : flutes(COULEUR[ton], 1.5, 3),
                  border: ton === "perte" ? `2px dashed ${COULEUR.perte}` : undefined,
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
        <div className="mr-16 md:mr-0">
          <Regle avant={a} apres={b} couleur={COULEUR[ton]} />
        </div>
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
    <ul className="flex flex-col text-[13px]" title={`Source: ${source}`}>
      {series.map((s, k) => {
        const largeur = (Math.abs(s.valeur) / max) * 50;
        return (
          <li key={s.id} className="contents">
            {s.avant ? (
              <p className="etiquette border-t border-trait pt-4 pb-1.5 text-texte">{s.avant}</p>
            ) : null}
            <div
              className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_4.5rem] items-center gap-x-4 border-t border-trait py-1"
              aria-label={`${s.libelle}: ${pts(s.valeur)}${s.retenue ? ", kept" : ""}`}
            >
              <span className={cn("truncate", s.retenue ? "font-semibold" : "text-secondaire")}>
                {s.libelle}
              </span>
              <span className="relative h-4">
                {/* The zero line, graduated like a rule: a tick every tenth of the widest gap. */}
                <span aria-hidden className="absolute inset-y-[-3px] left-1/2 border-l border-texte/60" />
                <span
                  aria-hidden
                  className="absolute inset-x-0 bottom-[-3px] h-[3px] [background:repeating-linear-gradient(90deg,var(--line)_0_1px,transparent_1px_10%)]"
                />
                <span
                  className={cn("absolute inset-y-0", styles.pousseCentre)}
                  style={
                    {
                      width: `${largeur}%`,
                      left: s.valeur >= 0 ? "50%" : `${50 - largeur}%`,
                      transformOrigin: s.valeur >= 0 ? "left center" : "right center",
                      background: s.retenue
                        ? flutes("var(--status-keep)", 1.5, 3)
                        : flutes("color-mix(in srgb, var(--surface-steel) 75%, transparent)", 1, 3),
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
