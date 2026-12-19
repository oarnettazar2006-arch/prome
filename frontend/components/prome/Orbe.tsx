"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { Embleme } from "./Embleme";

export type EtatOrbe = "repos" | "ecoute" | "analyse";

/** While PROME chooses, everything inside the orb turns this many times faster. */
const VITESSE_ANALYSE = 3;

type OrbeProps = {
  /** "repos": nothing live. "ecoute": a voice is coming in. "analyse": PROME is working on it. */
  etat?: EtatOrbe;
  /** Loudness of the voice, 0 to 1. The orb and its rings follow it. */
  niveau?: number;
  /** Size comes from the font size: the orb is one em wide. */
  className?: string;
};

/**
 * The orb: a bubble of white fluted glass, a liquid of ember and black turning
 * inside, the knot caught in the glass. Its outline breathes and thin arcs orbit it.
 * It swells with the voice while PROME listens, and everything speeds up while
 * PROME chooses. It never moves for decoration: at rest it is grey and still.
 */
export function Orbe({ etat = "repos", niveau = 0, className }: OrbeProps) {
  const ref = useRef<HTMLSpanElement>(null);

  // The speed changes on the running animations, so nothing jumps when the state
  // changes: a new CSS duration would restart each turn from another angle.
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof el.getAnimations !== "function") return;
    const vitesse = etat === "analyse" ? VITESSE_ANALYSE : 1;
    for (const a of el.getAnimations({ subtree: true })) {
      if (a instanceof CSSAnimation) a.updatePlaybackRate(vitesse);
    }
  }, [etat]);

  const style = { "--niveau": etat === "ecoute" ? niveau : 0 } as CSSProperties;
  return (
    <span ref={ref} aria-hidden data-etat={etat} style={style} className={cn("orbe", className)}>
      {/* The knot sits inside the glass: over the liquid, under the flutes and the gloss. */}
      <span className="orbe-corps">
        <span className="orbe-liquide" />
        <Embleme className="orbe-coeur" />
      </span>
    </span>
  );
}

/** Relative height of each bar: the middle ones rise higher, like a voice. */
const BARRES = [0.55, 0.9, 1, 0.72, 0.95, 0.5];

type OndesProps = {
  /** The bars move only while a voice is live. Otherwise they rest as dots. */
  actif?: boolean;
  /** Loudness of the voice, 0 to 1. */
  niveau?: number;
  /** Height comes from the font size: the bars are one em tall. */
  className?: string;
};

/** Sound waves: six round bars that follow the voice. */
export function Ondes({ actif = false, niveau = 0.6, className }: OndesProps) {
  return (
    <span
      aria-hidden
      data-actif={actif}
      style={{ "--niveau": niveau } as CSSProperties}
      className={cn("ondes", className)}
    >
      {BARRES.map((h, k) => (
        <i key={k} style={{ "--h": h, "--k": k } as CSSProperties} />
      ))}
    </span>
  );
}
