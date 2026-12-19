"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Picto } from "./Embleme";
import { Ondes, Orbe } from "./Orbe";

type Props = {
  /** Floating in the corner of the space (default), or in the flow of the page. */
  flottant?: boolean;
  /** Lifts the button above a bar fixed to the bottom of the screen. */
  auDessusDeLaBarre?: boolean;
  /** Phone screens: a round button, the label stays for screen readers. */
  compact?: boolean;
};

type Micro = "ferme" | "demande" | "ouvert" | "refuse";

const MESSAGE: Record<Exclude<Micro, "ferme">, { titre: string; texte: string }> = {
  demande: { titre: "Microphone requested", texte: "Allow the microphone in the browser." },
  ouvert: {
    titre: "Microphone on",
    texte:
      "The orb follows your voice. Nothing is recorded or sent: the engine is not yet connected to the microphone.",
  },
  refuse: {
    titre: "Microphone off",
    texte: "The browser did not give the microphone. Allow it, then try again.",
  },
};

/**
 * "Say what you want to do": always within reach. The orb follows the real voice,
 * measured in the browser. PROME will answer with a decision, never a chat.
 */
export function MicButton({
  flottant = true,
  auDessusDeLaBarre = false,
  compact = false,
}: Props) {
  const [micro, setMicro] = useState<Micro>("ferme");
  const [niveau, setNiveau] = useState(0);
  const couper = useRef<(() => void) | null>(null);
  const monte = useRef(true);

  useEffect(() => {
    monte.current = true;
    return () => {
      monte.current = false;
      couper.current?.();
    };
  }, []);

  async function ouvrir() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicro("refuse");
      return;
    }
    setMicro("demande");
    try {
      const flux = await navigator.mediaDevices.getUserMedia({ audio: true });
      const eteindre = () => flux.getTracks().forEach((piste) => piste.stop());
      if (!monte.current) {
        eteindre();
        return;
      }
      // The loudness is measured here, in the page. The sound itself goes nowhere.
      const contexte = new AudioContext();
      const analyseur = contexte.createAnalyser();
      analyseur.fftSize = 512;
      contexte.createMediaStreamSource(flux).connect(analyseur);
      const tampon = new Uint8Array(analyseur.fftSize);
      let image = 0;
      let dernier = 0;
      const lire = (t: number) => {
        image = requestAnimationFrame(lire);
        if (t - dernier < 60) return;
        dernier = t;
        analyseur.getByteTimeDomainData(tampon);
        let somme = 0;
        for (const v of tampon) somme += ((v - 128) / 128) ** 2;
        setNiveau(Math.min(1, Math.sqrt(somme / tampon.length) * 5));
      };
      image = requestAnimationFrame(lire);
      couper.current = () => {
        cancelAnimationFrame(image);
        eteindre();
        void contexte.close();
      };
      setMicro("ouvert");
    } catch {
      if (monte.current) setMicro("refuse");
    }
  }

  function fermer() {
    couper.current?.();
    couper.current = null;
    setNiveau(0);
    setMicro("ferme");
  }

  const ouvert = micro !== "ferme";
  return (
    <div
      className={cn(
        "flex flex-col items-end gap-2",
        flottant && "fixed right-4 z-40 sm:right-6",
        flottant && (auDessusDeLaBarre ? "bottom-28" : "bottom-4 sm:bottom-6"),
      )}
    >
      {micro !== "ferme" ? (
        <div
          role="status"
          className="toast flex w-[min(21rem,calc(100vw-2rem))] items-center gap-4 rounded-2xl border border-trait bg-surface py-4 pr-5 pl-4 text-texte shadow-[0_24px_60px_-24px_rgba(17,18,20,0.45)]"
        >
          <Orbe
            etat={micro === "ouvert" ? "ecoute" : "repos"}
            niveau={niveau}
            className="m-3 text-[56px]"
          />
          <div className="flex min-w-0 flex-col gap-1">
            <p className="etiquette flex items-center gap-2.5 text-vermilion-texte">
              {MESSAGE[micro].titre}
              <Ondes
                actif={micro === "ouvert"}
                niveau={niveau}
                className="text-[13px] text-vermilion"
              />
            </p>
            <p className="text-[13px] leading-snug text-secondaire">{MESSAGE[micro].texte}</p>
          </div>
        </div>
      ) : null}
      <button
        type="button"
        aria-pressed={ouvert}
        onClick={ouvert ? fermer : ouvrir}
        className={cn(
          "inline-flex min-h-14 items-center justify-center gap-3 rounded-full bg-ink text-[16px] font-semibold text-frost shadow-[0_12px_32px_-10px_rgba(17,18,20,0.55)] transition-transform duration-150 active:scale-[0.96]",
          compact ? "size-14" : "pr-6 pl-5",
        )}
      >
        {micro === "ouvert" ? (
          <Ondes actif niveau={niveau} className="text-[20px] text-vermilion" />
        ) : (
          <Picto id="micro" className="text-[22px] text-vermilion" />
        )}
        <span className={cn(compact && "sr-only")}>
          {ouvert ? "Turn off the microphone" : "Say what you want to do"}
        </span>
      </button>
    </div>
  );
}
