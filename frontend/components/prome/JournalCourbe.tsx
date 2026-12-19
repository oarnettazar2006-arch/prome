import type { PointCourbe } from "@/lib/api/types";
import { cn } from "@/lib/utils";

/** 0.5679 becomes "57 %". */
function pourcent(part: number): string {
  return `${Math.round(part * 100)}\u00a0%`;
}

/** "2025-T1" becomes ["T1", "2025"]. */
function decoupe(trimestre: string): [string, string] {
  const [annee, t] = trimestre.split("-");
  return [t ?? trimestre, t ? annee : ""];
}

type TraceProps = {
  points: PointCourbe[];
  largeur: number;
  hauteur: number;
  resume: string;
  className?: string;
};

/**
 * One drawing of the curve, at a given size. Two lines: without the lessons
 * (grey), with the lessons PROME kept (green). The gap between them is tinted.
 * Colours come from the theme of the panel, so it reads on black.
 */
function Trace({ points, largeur: L, hauteur: H, resume, className }: TraceProps) {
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

  const x = (i: number) =>
    marge.gauche + (i * (L - marge.gauche - marge.droite)) / (points.length - 1);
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

  return (
    <svg
      viewBox={`0 0 ${L} ${H}`}
      role="img"
      aria-label={resume}
      className={cn("w-full", className)}
    >
      <title>{resume}</title>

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
            Les leçons comptent
          </text>
        </g>
      ) : null}

      {ecart ? <path d={ecart} fill="var(--keep-text)" opacity="0.16" /> : null}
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
        <circle key={`s${i}`} cx={x(i)} cy={y(v)} r="2.5" fill="var(--text-muted)" />
      ))}
      {avec.map(([i, v]) => (
        <circle key={`a${i}`} cx={x(i)} cy={y(v)} r="3" fill="var(--keep-text)" />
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
        const serre =
          i === 0 && points.length > 1 && decoupe(points[1].trimestre)[1] !== annee;
        return (
          <g key={p.trimestre}>
            <text
              x={x(i)}
              y={H - marge.bas + 19}
              fontSize="12"
              textAnchor="middle"
              fill="var(--text-muted)"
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
  );
}

type Props = {
  points: PointCourbe[];
  /** One sentence that says what the curve shows, for screen readers and the tooltip. */
  resume: string;
};

/**
 * The learning curve of the night log. Drawn twice, so that the labels keep a
 * readable size: a wide drawing on a computer, a narrow one on a phone.
 * Only one of the two is displayed, so only one is read aloud.
 */
export function JournalCourbe({ points, resume }: Props) {
  if (points.length < 2) return null;
  return (
    <>
      <Trace points={points} largeur={500} hauteur={400} resume={resume} className="max-md:hidden" />
      <Trace points={points} largeur={340} hauteur={260} resume={resume} className="md:hidden" />
    </>
  );
}
