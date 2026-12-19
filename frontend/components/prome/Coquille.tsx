import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Embleme, Picto } from "./Embleme";
import { ESPACES } from "./espaces";
import { BoutonLangue } from "./Langue";
import { Notifications } from "./Notifications";
import { Portrait } from "./Portrait";
import { SurvolFluide } from "./SurvolFluide";

type Props = {
  /** Path of the current space, to mark it in the rail. */
  ici: string;
  /** Title of the screen, in capitals. */
  titre: string;
  /** One line under the role: who the screen is for. */
  pour?: string;
  /** Why the screen reads example data. The label itself always shows (team rule). */
  simule?: string;
  /** The label itself, for a screen where everything is computed live on the event's data. */
  mention?: string;
  /** First name of the person signed in on this screen: their portrait sits by the bell. */
  qui?: string;
  /**
   * The screen is a phone app shown on a computer: on a real phone the rail and
   * the bar disappear, and the app fills the screen on its own.
   */
  telephoneNu?: boolean;
  children: ReactNode;
};

/**
 * The frame of a computer screen: a black rail on the left with the emblem and
 * the spaces, and the band of material on top, which carries the small title,
 * the bell and the portrait. A screen that opens with `Tete` continues the same
 * band downwards: the banner reaches the top of the window.
 * Hovering a space in the rail slides out a card that says what is in it.
 * On a phone the rail lies down and becomes a black strip above the band.
 */
export function Coquille({
  ici,
  titre,
  pour,
  simule,
  mention = "Simulated data",
  qui,
  telephoneNu,
  children,
}: Props) {
  const prets = ESPACES.filter((e) => e.pret);
  return (
    <div className="flex min-h-dvh flex-1 flex-col md:flex-row">
      <nav
        aria-label="Spaces"
        className={cn(
          "z-40 flex shrink-0 items-center bg-obsidian px-1.5 py-1.5 md:sticky md:top-0 md:h-dvh md:w-[var(--rail)] md:flex-col md:gap-0 md:px-0 md:py-3",
          telephoneNu && "max-md:hidden",
        )}
      >
        <Link
          href="/"
          aria-label="PROME home"
          className="grid h-11 w-10 place-items-center text-[30px] md:w-11 text-white transition-transform duration-200 hover:rotate-[36deg] active:scale-[0.94] md:mb-4"
        >
          <Embleme />
        </Link>
        <SurvolFluide className="flex items-center [--survol-couleur:rgba(255,255,255,0.12)] md:flex-col md:gap-2">
          {prets.map((e) => {
            const actif = e.chemin === ici;
            return (
              <Link
                key={e.chemin}
                href={e.href}
                data-survol
                aria-label={`${e.titre}. ${e.pour}`}
                aria-current={actif ? "page" : undefined}
                className={cn(
                  "group relative flex size-11 flex-col items-center justify-center gap-1 rounded-[14px] text-[22px] transition-[color,background-color,transform] duration-150 active:scale-[0.94] md:h-[60px] md:w-[60px]",
                  actif ? "bg-white text-ink" : "text-white/70 hover:text-white",
                )}
              >
                {/* The ember dash of the current space, on the edge of the rail. */}
                {actif ? (
                  <span
                    aria-hidden
                    className="absolute top-1/2 -left-[6px] hidden h-7 w-[3px] -translate-y-1/2 bg-vermilion md:block"
                  />
                ) : null}
                <Picto
                  id={e.picto}
                  className="transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:scale-110"
                />
                {/* A long name ("Management") is set a little tighter to stay inside the 60 px cell. */}
                <span
                  className={cn(
                    "hidden leading-none font-semibold md:block",
                    e.nom.length > 9 ? "text-[9.5px] tracking-[-0.02em]" : "text-[10.5px]",
                  )}
                >
                  {e.nom}
                </span>

                {/* What is in this space: slides out on hover or keyboard focus. */}
                <span
                  aria-hidden
                  className="pointer-events-none absolute top-1/2 left-[calc(100%+14px)] z-50 hidden w-[320px] -translate-x-2 -translate-y-1/2 items-center gap-4 rounded-2xl bg-white p-3 pr-5 text-left text-texte opacity-0 shadow-[0_28px_60px_-22px_rgba(11,11,12,0.55)] ring-1 ring-trait transition-[opacity,translate] duration-200 ease-out group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 md:flex"
                >
                  <span className="matiere grid size-[76px] shrink-0 place-items-center overflow-hidden rounded-xl text-[38px] text-white">
                    <Picto
                      id={e.picto}
                      className="scale-50 -rotate-12 opacity-0 transition-[scale,rotate,opacity] delay-75 duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-100 group-hover:rotate-0 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:rotate-0 group-focus-visible:opacity-100"
                    />
                  </span>
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="titre text-[20px]">{e.titre}</span>
                    <span className="text-[13.5px] leading-snug font-normal text-secondaire">
                      {e.pour}
                    </span>
                    <span className="etiquette text-[12px] text-vermilion-texte">{e.format}</span>
                  </span>
                </span>
              </Link>
            );
          })}
        </SurvolFluide>
        {/* On a phone the switch sits at the end of the black strip. */}
        <BoutonLangue className="ml-auto md:hidden" />
      </nav>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* The top of the band: same sheet as `Tete`, which carries on right under it. */}
        <header
          className={cn(
            "bande relative z-30 flex h-16 shrink-0 items-center gap-x-4 px-5 md:px-8",
            telephoneNu && "max-md:hidden",
          )}
          style={{ "--bande-x": "var(--rail)", "--bande-y": "0px" } as CSSProperties}
        >
          <h1 className="titre text-[24px] text-white">{titre}</h1>
          {pour ? (
            <p className="etiquette hidden min-w-0 truncate text-white/75 sm:block">{pour}</p>
          ) : null}
          {/* One white capsule on the band: it reads on the red and on the grey alike.
              On a phone it gives way: a long label wraps on two lines instead of pushing the page. */}
          {/* On a computer the FR/EN switch sits on the band, left of the capsule. */}
          <BoutonLangue className="ml-auto hidden md:grid" />
          <div className="ml-auto flex h-11 min-w-0 items-center gap-1 rounded-full bg-white pr-1 pl-4 text-texte shadow-[0_10px_24px_-14px_rgba(11,11,12,0.6)] sm:shrink-0 md:ml-0">
            <p role="note" title={simule} className="etiquette min-w-0 pr-1 text-balance max-sm:leading-[1.2]">
              {mention}
            </p>
            <Notifications />
            {qui ? (
              <span className="flex items-center gap-2 pr-0.5 lg:pr-3">
                <Portrait prenom={qui} className="text-[36px]" />
                <span className="etiquette hidden lg:block">{qui}</span>
              </span>
            ) : null}
          </div>
        </header>
        <div className="fondu flex flex-1 flex-col">{children}</div>
      </div>
    </div>
  );
}
