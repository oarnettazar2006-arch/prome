"use client";

import { useId, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent } from "react";
import type { PointCourbe } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { Chiffre } from "./Chiffre";
import { milliers } from "./depuis-api";

/** 0.5679 becomes "57%". */
function pourcent(part: number): string {
  return `${Math.round(part * 100)}%`;
}

/** 0.0637 becomes "+6.4 pt". */
function enPoints(ecart: number): string {
  const v = (Math.abs(ecart) * 100).toLocaleString("en-GB", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  return `${ecart < 0 ? "−" : "+"}${v}\u00a0pt`;
}

/** "2025-T1" becomes ["Q1", "2025"]. */
function decoupe(trimestre: string): [string, string] {
  const [annee, t] = trimestre.split("-");
  return t ? [t.replace(/^T/, "Q"), annee] : [trimestre, ""];
}

/** "2025-T1" becomes "Q1 2025". */
function trimestreFr(trimestre: string): string {
  const [t, annee] = decoupe(trimestre);
  return annee ? `${t} ${annee}` : t;
}

/** The full reading of one quarter, for screen readers. */
function lecture(p: PointCourbe): string {
  const avec =
    p.top3AvecLecons === null
      ? "lessons not learned yet"
      : `${pourcent(p.top3AvecLecons)} with, gap ${enPoints(p.top3AvecLecons - p.top3)}`;
  return `${trimestreFr(p.trimestre)}: ${pourcent(p.top3)} without the lessons, ${avec}, ${milliers(p.nbCas)} breakdowns`;
}

const GLISSE = "transform 180ms var(--ease), opacity 180ms ease-out";

type TraceProps = {
  points: PointCourbe[];
  largeur: number;
  hauteur: number;
  resume: string;
  /** The quarter under the pointer or the focus, or `null` when nobody is reading. */
  actif: number | null;
  choisir: (index: number | null) => void;
  className?: string;
};

/**
 * One drawing of the curve, at a given size. Two lines: without the lessons
 * (grey ink), with the lessons PROME kept (green). The gap between them is tinted.
 * Over the drawing, one invisible button per quarter: the pointer, a finger or the
 * arrow keys pick a quarter, a vertical mark follows it and its two dots grow.
 */
function Trace({ points, largeur: L, hauteur: H, resume, actif, choisir, className }: TraceProps) {
  const cadre = useRef<HTMLDivElement>(null);
  const motif = `cannelures-${useId().replace(/:/g, "")}`;
  const boutons = useRef<Array<HTMLButtonElement | null>>([]);
  const n = points.length;
  const marge = { haut: 26, bas: 46, gauche: 44, droite: 58 };
  const valeurs = points.flatMap((p) =>
    p.top3AvecLecons === null ? [p.top3] : [p.top3, p.top3AvecLecons],
  );
  // Round bounds, one line every 20 points.
  const bas = Math.floor(Math.min(...valeurs) * 5) / 5;
  const haut = Math.ceil(Math.max(...valeurs) * 5) / 5;
  const etendue = haut - bas || 0.2;
  const paliers: number[] = [];
  for (let v = bas; v <= haut + 0.001; v += 0.2) paliers.push(Math.round(v * 10) / 10);

  const pas = (L - marge.gauche - marge.droite) / (n - 1);
  const x = (i: number) => marge.gauche + i * pas;
  const y = (v: number) => marge.haut + ((haut - v) * (H - marge.haut - marge.bas)) / etendue;
  const ligne = (serie: Array<[number, number]>) =>
    serie.map(([i, v], k) => `${k === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");

  const sans = points.map((p, i): [number, number] => [i, p.top3]);
  const avec = points.flatMap((p, i): Array<[number, number]> =>
    p.top3AvecLecons === null ? [] : [[i, p.top3AvecLecons]],
  );
  const finSans = sans[sans.length - 1];
  const finAvec = avec[avec.length - 1];
  const debutAvec = avec[0];
  // The tinted gap: along the green line, then back along the grey one.
  const ecart =
    avec.length > 1
      ? `${ligne(avec)} ${avec
          .slice()
          .reverse()
          .map(([i]) => `L${x(i).toFixed(1)} ${y(points[i].top3).toFixed(1)}`)
          .join(" ")} Z`
      : null;

  const borne = (i: number) => Math.min(n - 1, Math.max(0, i));

  /** The quarter nearest to a position on the screen. */
  function indexDepuis(clientX: number): number {
    const r = cadre.current?.getBoundingClientRect();
    if (!r || r.width === 0) return n - 1;
    const vx = ((clientX - r.left) / r.width) * L;
    return borne(Math.round((vx - marge.gauche) / pas));
  }

  function auClavier(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const cible =
      e.key === "ArrowRight"
        ? i + 1
        : e.key === "ArrowLeft"
          ? i - 1
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? n - 1
              : null;
    if (cible === null) return;
    e.preventDefault();
    boutons.current[borne(cible)]?.focus();
  }

  const grossi = (i: number): CSSProperties => ({
    transformBox: "fill-box",
    transformOrigin: "center",
    transform: actif === i ? "scale(2)" : "scale(1)",
    transition: GLISSE,
  });

  return (
    <div
      ref={cadre}
      className={cn("relative touch-pan-y select-none", className)}
      onPointerMove={(e) => choisir(indexDepuis(e.clientX))}
      onPointerDown={(e) => choisir(indexDepuis(e.clientX))}
      onPointerLeave={(e) => {
        // A finger that lifts keeps its quarter: only the mouse lets go.
        if (e.pointerType === "mouse") choisir(null);
      }}
    >
      <svg viewBox={`0 0 ${L} ${H}`} role="img" aria-label={resume} className="block w-full">
        <title>{resume}</title>
        {/* The gap between the two lines is drawn in flutes, the glass of the logo. */}
        <defs>
          <pattern id={motif} width="4" height="4" patternUnits="userSpaceOnUse">
            <line x1="0.75" x2="0.75" y1="0" y2="4" stroke="var(--status-keep)" strokeWidth="1.25" />
          </pattern>
        </defs>
        {/* A graduated rule on the left: a tick every 5 points, a long one at each figure. */}
        <line
          x1={marge.gauche}
          x2={marge.gauche}
          y1={y(haut)}
          y2={y(bas)}
          stroke="var(--text)"
          strokeOpacity="0.55"
          strokeWidth="1"
        />
        {Array.from({ length: Math.round((haut - bas) / 0.05) + 1 }, (_, k) => bas + k * 0.05).map((v) => {
          const long = Math.abs(Math.round(v * 100) % 20) === 0;
          return (
            <line
              key={`g${v.toFixed(2)}`}
              x1={marge.gauche - (long ? 6 : 3)}
              x2={marge.gauche}
              y1={y(v)}
              y2={y(v)}
              stroke="var(--text)"
              strokeOpacity={long ? 0.55 : 0.35}
              strokeWidth="1"
            />
          );
        })}

        {paliers.map((v) => (
          <g key={v}>
            <line
              x1={marge.gauche}
              x2={L - marge.droite}
              y1={y(v)}
              y2={y(v)}
              stroke="var(--line)"
              strokeWidth="1"
            />
            <text
              x={marge.gauche - 10}
              y={y(v) + 4}
              fontSize="12"
              textAnchor="end"
              fill="var(--text-muted)"
            >
              {pourcent(v)}
            </text>
          </g>
        ))}

        {debutAvec ? (
          <g>
            <line
              x1={x(debutAvec[0])}
              x2={x(debutAvec[0])}
              y1={marge.haut - 8}
              y2={H - marge.bas}
              stroke="var(--keep-text)"
              strokeWidth="1"
              strokeDasharray="2 4"
            />
            <text
              x={x(debutAvec[0]) + 7}
              y={marge.haut - 12}
              fontSize="12"
              fontWeight="500"
              fill="var(--keep-text)"
            >
              Lessons count
            </text>
          </g>
        ) : null}

        {/* The mark of the quarter being read. It slides from one quarter to the next. */}
        <line
          x1={0}
          x2={0}
          y1={marge.haut - 8}
          y2={H - marge.bas}
          stroke="var(--text)"
          strokeWidth="1"
          style={{
            transform: `translateX(${x(actif ?? n - 1).toFixed(1)}px)`,
            opacity: actif === null ? 0 : 0.5,
            transition: GLISSE,
          }}
        />

        {ecart ? <path d={ecart} fill={`url(#${motif})`} opacity="0.55" /> : null}
        <path
          d={ligne(sans)}
          fill="none"
          stroke="var(--text-muted)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {avec.length > 1 ? (
          <path
            d={ligne(avec)}
            fill="none"
            stroke="var(--keep-text)"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        ) : null}
        {sans.map(([i, v]) => (
          <circle
            key={`s${i}`}
            cx={x(i)}
            cy={y(v)}
            r="2.5"
            fill="var(--text-muted)"
            style={grossi(i)}
          />
        ))}
        {avec.map(([i, v]) => (
          <circle key={`a${i}`} cx={x(i)} cy={y(v)} r="3" fill="var(--keep-text)" style={grossi(i)} />
        ))}

        <text
          x={x(finSans[0]) + 10}
          y={y(finSans[1]) + 5}
          fontSize="14"
          fontWeight="500"
          fill="var(--text-muted)"
        >
          {pourcent(finSans[1])}
        </text>
        {finAvec ? (
          <text
            x={x(finAvec[0]) + 10}
            y={y(finAvec[1]) + 5}
            fontSize="14"
            fontWeight="600"
            fill="var(--keep-text)"
          >
            {pourcent(finAvec[1])}
          </text>
        ) : null}

        {points.map((p, i) => {
          const [t, annee] = decoupe(p.trimestre);
          const nouvelleAnnee = i === 0 || decoupe(points[i - 1].trimestre)[1] !== annee;
          // A first year of one quarter only: its label leans left, away from the next year.
          const serre = i === 0 && n > 1 && decoupe(points[1].trimestre)[1] !== annee;
          return (
            <g key={p.trimestre}>
              <text
                x={x(i)}
                y={H - marge.bas + 19}
                fontSize="12"
                fontWeight={actif === i ? 700 : 400}
                textAnchor="middle"
                fill={actif === i ? "var(--text)" : "var(--text-muted)"}
              >
                {t}
              </text>
              {nouvelleAnnee ? (
                <text
                  x={serre ? x(i) + 8 : x(i)}
                  y={H - marge.bas + 36}
                  fontSize="12"
                  fontWeight="600"
                  textAnchor={serre ? "end" : "middle"}
                  fill="var(--text)"
                >
                  {annee}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>

      {/* One button per quarter, laid over its column. Only one takes the Tab key:
          the arrows move from one quarter to the next. */}
      <div role="group" aria-label="Quarters of the curve" className="absolute inset-0">
        {points.map((p, i) => (
          <button
            key={p.trimestre}
            ref={(el) => {
              boutons.current[i] = el;
            }}
            type="button"
            tabIndex={i === (actif ?? n - 1) ? 0 : -1}
            aria-label={lecture(p)}
            onFocus={() => choisir(i)}
            onBlur={() => choisir(null)}
            onKeyDown={(e) => auClavier(e, i)}
            className="absolute inset-y-0 cursor-crosshair rounded-md focus-visible:bg-ink/[0.05] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink/60"
            style={{ left: `${((x(i) - pas / 2) / L) * 100}%`, width: `${(pas / L) * 100}%` }}
          />
        ))}
      </div>
    </div>
  );
}

type Props = {
  points: PointCourbe[];
  /** One sentence that says what the curve shows, for screen readers and the tooltip. */
  resume: string;
  /** Where the figures come from, without the quarter: "calculé par l'app le … (GET …)". */
  source: string;
  className?: string;
};

/**
 * The learning curve, and its reading. Used by the night log and by "Ce que
 * PROME a fait" on the direction screen. The two large figures above the
 * drawing follow the quarter under the pointer, the finger or the arrow keys,
 * and come back to the last quarter when nobody reads.
 * Drawn twice, so that the labels keep a readable size: a wide drawing on a
 * computer, a narrow one on a phone. Only one of the two is displayed.
 * Never wider than 640 px: past that the drawing would only get taller.
 */
export function JournalCourbe({ points, resume, source, className }: Props) {
  const [actif, setActif] = useState<number | null>(null);
  if (points.length < 2) return null;

  const p = points[Math.min(points.length - 1, actif ?? points.length - 1)];
  const sourceP = `${milliers(p.nbCas)} breakdowns, ${trimestreFr(p.trimestre)}, ${source}`;
  const ecart = p.top3AvecLecons === null ? null : p.top3AvecLecons - p.top3;

  return (
    <div className={cn("flex w-full max-w-[640px] flex-col gap-5", className)}>
      <div>
        <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-trait py-3">
          <span className="titre text-[22px]">{trimestreFr(p.trimestre)}</span>
          <span className="etiquette text-secondaire tabular-nums">
            {actif === null ? "Last quarter · " : ""}
            {ecart === null ? "lessons not learned yet" : `gap ${enPoints(ecart)}`} ·{" "}
            {milliers(p.nbCas)} breakdowns
          </span>
        </p>
        <dl
          className="grid grid-cols-2 border-y border-trait"
          style={{ "--taille-chiffre": "64px" } as CSSProperties}
        >
          <div className="flex flex-col py-4 pr-4">
            <dd className="flex min-h-16 items-center text-keep-texte">
              {p.top3AvecLecons === null ? (
                <span className="titre text-[30px] text-secondaire">Not yet</span>
              ) : (
                <Chiffre
                  cle
                  valeur={pourcent(p.top3AvecLecons)}
                  source={sourceP}
                  className="no-underline"
                />
              )}
            </dd>
            <dt className="text-[15px] leading-snug">with the kept lessons</dt>
          </div>
          <div className="flex flex-col border-l border-trait py-4 pl-5">
            <dd className="flex min-h-16 items-center">
              <Chiffre cle valeur={pourcent(p.top3)} source={sourceP} className="no-underline" />
            </dd>
            <dt className="text-[15px] leading-snug">without the lessons</dt>
          </div>
        </dl>
      </div>

      <figure className="flex flex-col gap-4">
        <Trace
          points={points}
          largeur={500}
          hauteur={380}
          resume={resume}
          actif={actif}
          choisir={setActif}
          className="max-md:hidden"
        />
        <Trace
          points={points}
          largeur={340}
          hauteur={260}
          resume={resume}
          actif={actif}
          choisir={setActif}
          className="md:hidden"
        />
        <figcaption className="flex flex-wrap gap-x-6 gap-y-1 text-[13px]">
          <span className="inline-flex items-center gap-2 text-secondaire">
            <span aria-hidden className="h-0.5 w-5 bg-secondaire" />
            Without the lessons
          </span>
          <span className="inline-flex items-center gap-2 text-keep-texte">
            <span aria-hidden className="h-[3px] w-5 bg-keep-texte" />
            With the kept lessons
          </span>
          <span className="text-secondaire max-md:hidden">
            Hover a quarter, or move through them with the arrow keys.
          </span>
        </figcaption>
      </figure>
    </div>
  );
}
