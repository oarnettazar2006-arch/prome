import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Embleme, Picto } from "@/components/prome/Embleme";
import { ESPACES } from "@/components/prome/espaces";
import { Lueur } from "@/components/prome/Lueur";

const buildTime = new Date(
  process.env.NEXT_PUBLIC_BUILD_TIME ?? 0,
).toLocaleString("fr-FR", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Europe/Paris",
});

/**
 * The loop of PROME, one verb per space: it listens to the call, sharpens the
 * visit, puts one decision in front of the management, and learns overnight.
 */
const TEMPS: Record<string, string> = {
  "/appel": "Écouter",
  "/technicien": "Agir juste",
  "/direction": "Décider",
  "/journal": "Apprendre",
};

// Home: one screen, no scroll. The material fills the window in high
// definition, a light follows the mouse behind the glass, the logo coils into
// place in the middle, the pitch sits low on the left, and the four spaces
// wait at the bottom, each under its dash, in the order of the loop.
export default function Home() {
  const prets = ESPACES.filter((e) => e.pret);
  return (
    <main
      className="matiere flex h-dvh min-h-[560px] flex-col overflow-hidden text-white"
      style={{ "--matiere": 'url("/brand/fond-origine-hd.webp")' } as CSSProperties}
    >
      <Lueur />
      {/* Veils: the top and the bottom stay readable on every part of the picture. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-[4] bg-[linear-gradient(to_bottom,rgba(11,11,12,0.38),rgba(11,11,12,0)_24%,rgba(11,11,12,0)_46%,rgba(11,11,12,0.84))]"
      />

      <header className="flex items-start justify-between gap-6 px-5 pt-5 sm:px-10 sm:pt-7">
        <p className="etiquette max-w-[16ch] text-white/70 sm:max-w-none">Version du {buildTime}</p>
        <p className="etiquette shrink-0 text-right text-white/90">Par Amdy et Oscar</p>
      </header>

      <div className="flex min-h-0 flex-1 items-center justify-center px-5">
        <p className="flex items-center gap-[0.2em] text-[min(16.5vw,30dvh)] leading-none sm:text-[min(19vw,30dvh)]">
          <Embleme mouvement="enroule" className="text-[1.14em]" />
          <span className="mot-prome">PROME</span>
        </p>
      </div>

      <div className="flex flex-col gap-5 px-5 pb-5 sm:gap-7 sm:px-10 sm:pb-8">
        <div className="flex flex-col gap-2.5">
          <h1 className="titre max-w-[19em] text-[clamp(22px,2.7vw,40px)]">
            <span className="monte">Chaque panne rend Brévane plus intelligente.</span>{" "}
            <span className="monte text-white/60" style={{ "--i": 2 } as CSSProperties}>
              Aujourd&apos;hui, elle l&apos;oublie.
            </span>
          </h1>
          <p
            className="entre max-w-[46ch] text-[15px] leading-snug text-white/85 sm:text-[17px]"
            style={{ "--i": 5 } as CSSProperties}
          >
            PROME écoute chaque appel et chaque visite, propose la décision avec sa preuve, retient
            ce que vous décidez, et s&apos;en sert la fois suivante.
          </p>
        </div>

        <nav aria-label="Espaces, dans l'ordre de la boucle">
          <ul className="grid grid-cols-2 gap-x-5 gap-y-2 lg:grid-cols-4 lg:gap-x-8">
            {prets.map((e, i) => (
              <li key={e.href} className="entre" style={{ "--i": i + 6 } as CSSProperties}>
                <Link
                  href={e.href}
                  className="group flex min-h-16 flex-col justify-center gap-1.5 border-t border-white/25 pt-3 transition-[border-color,transform] duration-200 hover:border-white/70 active:scale-[0.99]"
                >
                  {/* The dash: short and ember, it runs out when the pointer comes. */}
                  <span
                    aria-hidden
                    className="-mt-[14px] block h-[3px] w-7 bg-vermilion transition-[width] duration-300 ease-out group-hover:w-full group-focus-visible:w-full"
                  />
                  <span className="etiquette pt-1 text-white/70">{TEMPS[e.chemin] ?? e.format}</span>
                  <span className="flex items-center gap-2.5">
                    <Picto
                      id={e.picto}
                      className="text-[20px] transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:scale-110 sm:text-[22px]"
                    />
                    <span className="titre text-[17px] sm:text-[21px]">{e.titre}</span>
                    <ArrowUpRight
                      aria-hidden
                      className="ml-auto hidden size-4 shrink-0 opacity-60 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100 sm:block"
                    />
                  </span>
                  <span className="hidden text-[13px] leading-snug text-white/65 xl:block">
                    {e.pour}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </main>
  );
}
