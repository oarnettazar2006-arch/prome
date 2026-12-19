"use client";

import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type Rect = { x: number; y: number; l: number; h: number };

type Props = {
  children: ReactNode;
  className?: string;
};

/**
 * Fluid hover: one highlight glides from item to item under the pointer or the
 * keyboard focus, and fades in fresh each time it comes back.
 * Mark each item with `data-survol` and give it `relative`, to sit above the highlight.
 */
export function SurvolFluide({ children, className }: Props) {
  const racine = useRef<HTMLDivElement>(null);
  const [rect, setRect] = useState<Rect>({ x: 0, y: 0, l: 0, h: 0 });
  const [visible, setVisible] = useState(false);
  const [frais, setFrais] = useState(true);

  function viser(cible: EventTarget | null) {
    const boite = racine.current;
    const el = cible instanceof Element ? cible.closest<HTMLElement>("[data-survol]") : null;
    if (!boite || !el || !boite.contains(el)) return;
    const a = el.getBoundingClientRect();
    const b = boite.getBoundingClientRect();
    setFrais(!visible);
    setRect({ x: a.left - b.left, y: a.top - b.top, l: a.width, h: a.height });
    setVisible(true);
  }

  function surPointeur(e: PointerEvent<HTMLDivElement>) {
    // A finger has no hover: the highlight would stay stuck under it.
    if (e.pointerType === "mouse") viser(e.target);
  }

  return (
    <div
      ref={racine}
      className={cn("survol", className)}
      onPointerOver={surPointeur}
      onPointerLeave={() => setVisible(false)}
      onFocusCapture={(e) => {
        if (e.target instanceof HTMLElement && e.target.matches(":focus-visible")) viser(e.target);
      }}
      onBlurCapture={() => setVisible(false)}
    >
      <span
        aria-hidden
        data-frais={frais}
        className="survol-fond"
        style={{
          transform: `translate(${rect.x}px, ${rect.y}px)`,
          width: rect.l,
          height: rect.h,
          opacity: visible ? 1 : 0,
        }}
      />
      {children}
    </div>
  );
}
