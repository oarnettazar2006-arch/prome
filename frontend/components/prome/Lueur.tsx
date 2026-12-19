"use client";

import { useEffect, useRef } from "react";

/**
 * A light behind the fluted glass that follows the mouse. It only lives on
 * the home page. Nothing moves for a finger, nor with "reduced motion".
 */
export function Lueur() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let image = 0;
    function bouger(e: PointerEvent) {
      if (e.pointerType !== "mouse" || !el) return;
      cancelAnimationFrame(image);
      image = requestAnimationFrame(() => {
        el.style.setProperty("--lx", `${e.clientX}px`);
        el.style.setProperty("--ly", `${e.clientY}px`);
        el.dataset.vue = "true";
      });
    }
    window.addEventListener("pointermove", bouger, { passive: true });
    return () => {
      window.removeEventListener("pointermove", bouger);
      cancelAnimationFrame(image);
    };
  }, []);

  return <div ref={ref} aria-hidden className="lueur" />;
}
