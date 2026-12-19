import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Embleme, Picto } from "./Embleme";
import { ESPACES } from "./espaces";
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
 * The frame of a computer screen: a white page, a rail of material on the left
 * with the emblem and the spaces, a thin bar on top with the bell.
 * On a phone the rail lies down and becomes the top band.
 */
export function Coquille({
  ici,
  titre,
  pour,
  simule,
  mention = "Données simulées",
  qui,
  telephoneNu,
  children,
}: Props) {
  const prets = ESPACES.filter((e) => e.pret);
  return (
    <div className="flex min-h-dvh flex-1 flex-col md:flex-row">
      <nav
        aria-label="Espaces"
        className={cn(
          "bande z-20 flex shrink-0 items-center gap-1 px-3 py-1.5 md:sticky md:top-0 md:h-dvh md:w-[var(--rail)] md:flex-col md:gap-0 md:px-0 md:py-3",
          telephoneNu && "max-md:hidden",
        )}
      >
        <Link
          href="/"
          aria-label="Accueil de PROME"
          title="Accueil"
          className="grid size-11 place-items-center text-[28px] text-white transition-transform duration-150 active:scale-[0.94] md:mb-3"
        >
          <Embleme />
        </Link>
        <SurvolFluide className="flex items-center gap-1 [--survol-couleur:rgba(255,255,255,0.14)] md:flex-col md:gap-1.5">
          {prets.map((e) => {
            const actif = e.chemin === ici;
            return (
              <Link
                key={e.chemin}
                href={e.href}
                data-survol
                aria-label={e.titre}
                aria-current={actif ? "page" : undefined}
                title={e.titre}
                className={cn(
                  "relative flex size-11 flex-col items-center justify-center gap-1 rounded-xl text-[21px] transition-[color,transform] duration-150 active:scale-[0.94] md:h-[58px] md:w-[62px]",
                  actif ? "bg-white/[0.16] text-white ring-1 ring-white/35" : "text-white/75 hover:text-white",
                )}
              >
                <Picto id={e.picto} />
                <span className="hidden text-[10.5px] leading-none font-medium md:block">
                  {e.nom}
                </span>
              </Link>
            );
          })}
        </SurvolFluide>
      </nav>

      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className={cn(
            "relative z-30 flex min-h-16 shrink-0 flex-wrap items-center gap-x-5 gap-y-1 border-b border-trait px-5 py-2 md:px-8",
            telephoneNu && "max-md:hidden",
          )}
        >
          <h1 className="titre text-[28px]">{titre}</h1>
          {pour ? <p className="etiquette hidden text-secondaire sm:block">{pour}</p> : null}
          <div className="ml-auto flex items-center gap-3">
            <p role="note" title={simule} className="flex items-baseline gap-3">
              <span className="etiquette text-texte">{mention}</span>
              {simule ? (
                <span className="hidden max-w-[40ch] truncate text-[13px] text-secondaire 2xl:inline">
                  {simule}
                </span>
              ) : null}
            </p>
            <Notifications />
            {qui ? (
              <span className="flex items-center gap-2.5 border-l border-trait pl-4">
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
