import { useId, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

/** One file for the emblem and the pictograms, cached by the browser. */
const SPRITE = "/brand/prome-sprite.svg";

type EmblemeProps = {
  /**
   * "fixe": still. "enroule": the entrance, played once when it appears.
   * "serpent": a light travels round the knot. "vivant": the same, and each
   * strand lifts as the light passes. The loops run only while PROME really works.
   */
  mouvement?: "fixe" | "enroule" | "serpent" | "vivant";
  /** Size comes from the font size: the emblem is one em square. */
  className?: string;
};

/**
 * The fifteen pieces of the knot (symbols `e0` to `e14` of the sprite), measured
 * on the traced logo: `ux, uy` point away from the centre, `ph` is when the light
 * reaches the piece (0 to 1 of a turn). Every third piece is a strand on top.
 */
const PIECES: Array<[ux: number, uy: number, ph: number]> = [
  [0.268, -0.963, 0.29],
  [0.763, -0.646, 0.195],
  [0.867, -0.499, 0.166],
  [0.999, -0.046, 0.091],
  [0.854, 0.52, 0.996],
  [0.734, 0.679, 0.964],
  [0.381, 0.925, 0.895],
  [-0.182, 0.983, 0.804],
  [-0.336, 0.942, 0.779],
  [-0.738, 0.675, 0.701],
  [-0.989, 0.148, 0.607],
  [-1, -0.017, 0.581],
  [-0.869, -0.495, 0.501],
  [-0.406, -0.914, 0.4],
  [-0.255, -0.967, 0.374],
];

/** The pieces of one layer of the living knot: all of them, the strands on top, or the rest. */
function Pieces({ garder }: { garder: (i: number) => boolean }) {
  return (
    <svg className="emb" viewBox="0 0 100 100">
      {PIECES.map(([ux, uy, ph], i) =>
        garder(i) ? (
          <use
            key={i}
            href={`${SPRITE}#e${i}`}
            className="emb-pc"
            style={{ "--ux": ux, "--uy": uy, "--ph": ph } as CSSProperties}
          />
        ) : null,
      )}
    </svg>
  );
}

/**
 * The PROME emblem: a knot of five strands, traced from the logo.
 * `emb-s` holds the five strands on top, `emb-c` the ones underneath.
 */
export function Embleme({ mouvement = "fixe", className }: EmblemeProps) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");

  if (mouvement === "vivant") {
    return (
      <span aria-hidden className={cn("emb-serpent emb-vivant", className)}>
        <Pieces garder={() => true} />
        <span className="emb-voile">
          <Pieces garder={(i) => i % 3 === 0} />
        </span>
        <span className="emb-voile emb-voile-2">
          <Pieces garder={(i) => i % 3 !== 0} />
        </span>
      </span>
    );
  }

  if (mouvement === "serpent") {
    return (
      <span aria-hidden className={cn("emb-serpent", className)}>
        <svg className="emb">
          <use href={`${SPRITE}#emb`} />
        </svg>
        <span className="emb-voile">
          <svg className="emb">
            <use href={`${SPRITE}#emb-s`} />
          </svg>
        </span>
        <span className="emb-voile emb-voile-2">
          <svg className="emb">
            <use href={`${SPRITE}#emb-c`} />
          </svg>
        </span>
      </span>
    );
  }

  if (mouvement === "enroule") {
    // The arc runs 390 degrees, not 360: its end covers its start. A plain circle
    // leaves a slit of one pixel where both ends meet, at noon over the centre.
    const arc = (classe: string) => (
      <path
        className={classe}
        d="M80 50A30 30 0 1 1 20 50A30 30 0 1 1 80 50A30 30 0 0 1 75.98 65"
        fill="none"
        stroke="#fff"
        strokeWidth="64"
        pathLength={100}
        strokeDasharray="100 100"
        transform="rotate(-90 50 50)"
      />
    );
    return (
      <svg aria-hidden viewBox="0 0 100 100" className={cn("emb emb-enroule", className)}>
        <defs>
          <mask id={`${id}a`} maskUnits="userSpaceOnUse" x="-20" y="-20" width="140" height="140">
            {arc("emb-arc")}
          </mask>
          <mask id={`${id}b`} maskUnits="userSpaceOnUse" x="-20" y="-20" width="140" height="140">
            {arc("emb-arc emb-arc-2")}
          </mask>
        </defs>
        <g className="emb-rot">
          <g mask={`url(#${id}a)`}>
            <use href={`${SPRITE}#emb-s`} />
          </g>
          <g mask={`url(#${id}b)`}>
            <use href={`${SPRITE}#emb-c`} />
          </g>
        </g>
      </svg>
    );
  }

  return (
    <svg aria-hidden className={cn("emb", className)}>
      <use href={`${SPRITE}#emb`} />
    </svg>
  );
}

/** The "woven" set: sixteen pictograms drawn in the hand of the emblem. */
export type PictoId =
  | "appel"
  | "micro"
  | "camera"
  | "onde"
  | "piece"
  | "camion"
  | "outil"
  | "direction"
  | "journal"
  | "froid"
  | "historique"
  | "stock"
  | "contrat"
  | "alerte"
  | "planning"
  | "lieu";

export function Picto({ id, className }: { id: PictoId; className?: string }) {
  return (
    <svg aria-hidden className={cn("emb", className)}>
      <use href={`${SPRITE}#p-${id}`} />
    </svg>
  );
}
