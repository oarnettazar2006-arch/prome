"use client";

import { useState } from "react";
import Link from "next/link";
import { Embleme } from "./Embleme";
import { MicButton } from "./MicButton";
import { PhoneFrame } from "./PhoneFrame";
import { TechnicienNotice } from "./TechnicienNotice";
import { TechnicienScene, type EcranTechnicien } from "./TechnicienScene";

type Props = {
  /** Machine number, from `?machine=`. */
  machine: string;
  /** Day of the visit, "AAAA-MM-JJ", from `?date=`. */
  date: string;
  /** Why the app reads example data. */
  simule: string;
};

/** The band of material on top of the app: the knot, the machine, the simulated-data label. */
function Bande({ machine, simule }: { machine: string; simule: string }) {
  return (
    <header className="matiere flex h-[94px] shrink-0 items-end justify-between gap-4 px-5 pb-2 before:absolute before:inset-0 before:-z-10 before:bg-gradient-to-t before:from-black/50 before:to-transparent">
      <Link
        href="/"
        aria-label="Accueil de PROME"
        className="etiquette inline-flex min-h-11 items-center gap-2.5"
      >
        <Embleme className="text-[20px]" />
        {machine}
      </Link>
      <p role="note" title={simule} className="etiquette inline-flex min-h-11 items-center">
        Données simulées
      </p>
    </header>
  );
}

/**
 * The technician space. On a real phone: the app alone, full screen.
 * On a computer: the live app in a phone on the left, and on the right the
 * three screens of a visit as thumbnails. One state holds the current screen,
 * so a click on a thumbnail moves the big phone, and the big phone marks its thumbnail.
 */
export function TechnicienPoste({ machine, date, simule }: Props) {
  const [ecran, setEcran] = useState<EcranTechnicien>("verdict");
  return (
    <div className="flex flex-1 flex-col md:grid md:h-[calc(100dvh-64px)] md:flex-none md:grid-cols-[minmax(22.5rem,2fr)_minmax(0,3fr)]">
      <div className="flex flex-1 flex-col md:min-h-0 md:items-center md:justify-center md:border-r md:border-trait md:bg-papier">
        <PhoneFrame>
          <Bande machine={machine} simule={simule} />
          <main className="flex flex-1 flex-col overflow-x-clip">
            <TechnicienScene machine={machine} date={date} ecran={ecran} onEcran={setEcran} />
          </main>
          <MicButton auDessusDeLaBarre compact />
        </PhoneFrame>
      </div>
      <TechnicienNotice
        ecran={ecran}
        onEcran={setEcran}
        className="hidden md:flex md:min-h-0 md:overflow-y-auto"
        vignette={(e) => (
          <>
            <Bande machine={machine} simule={simule} />
            <div className="flex flex-1 flex-col overflow-x-clip">
              <TechnicienScene machine={machine} date={date} ecran={e} fige />
            </div>
          </>
        )}
      />
    </div>
  );
}
