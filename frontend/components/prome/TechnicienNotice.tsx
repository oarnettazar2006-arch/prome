"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { briefExemple as brief } from "@/lib/mocks/machines-brief";
import { propositionsExemple as propositions } from "@/lib/mocks/propositions";
import { PhoneFrame } from "./PhoneFrame";
import { Portrait } from "./Portrait";
import type { EcranTechnicien } from "./TechnicienScene";

const technicien = propositions.technicien;
/** The site of the technician, read where the engine lists the trucks. */
const site = propositions.pieces
  .flatMap((p) => p.camions)
  .find((c) => c.matricule === technicien?.matricule)?.site;

/** Height of a thumbnail phone: a share of the window, so the three always fit. */
const VIGNETTE = "min(360px, calc((100dvh - 64px) * 0.365))";

/** One block per screen of the app, named with the words of the app itself. */
const ECRANS: { ecran: EcranTechnicien; titre: string; texte: string }[] = [
  {
    ecran: "verdict",
    titre: "Le verdict",
    texte: `D'abord la photo que PROME demande, puis la panne répétée et le matériel à prendre. Lu : ${brief.nbVisites} déplacements, ${propositions.casSemblables} cas semblables, les stocks.`,
  },
  {
    ecran: "rapport",
    titre: "Le compte rendu",
    texte:
      "La cause, le matériel utilisé, le résultat, à voix haute. Le matériel dit se coche, le matériel en plus s'ajoute. Réponse trop courte : PROME demande une précision.",
  },
  {
    ecran: "envoye",
    titre: "Rapport validé",
    texte:
      "Le rapport rejoindra l'historique de la machine, relu à la prochaine panne. Ici, rien ne part chez Brévane.",
  },
];

type Props = {
  /** The screen the big phone shows now: its thumbnail is marked. */
  ecran: EcranTechnicien;
  /** A click on a thumbnail brings the big phone to that screen. */
  onEcran: (ecran: EcranTechnicien) => void;
  /** Draws the app, still, on the given screen: the real screens, not pictures. */
  vignette: (ecran: EcranTechnicien) => ReactNode;
  className?: string;
};

/**
 * The explanations next to the phone, on a computer only: the three screens of
 * a visit side by side, then the two moments where PROME asks for something.
 * Rules and space, no boxes. Every figure and every name comes from the example
 * answers of the engine. What is not plugged in yet is said as such.
 */
export function TechnicienNotice({ ecran, onEcran, vignette, className }: Props) {
  return (
    <aside
      aria-label="Ce que voit le technicien"
      className={cn("flex-col gap-3.5 px-8 py-4 xl:px-12 2xl:gap-6 2xl:py-8", className)}
    >
      <div className="flex flex-col gap-1.5">
        <p className="etiquette flex flex-wrap justify-between gap-x-6 text-secondaire">
          <span>Ce que voit le technicien</span>
          <span>
            Sur un vrai téléphone :{" "}
            <span className="text-texte">prome-plum.vercel.app/technicien</span>
          </span>
        </p>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <h2 className="titre text-[clamp(32px,3.1vw,50px)]">Une visite en 3 écrans</h2>
          {technicien ? (
            <div className="flex items-center gap-3">
              <Portrait prenom={technicien.prenom} className="text-[42px]" />
              <p className="flex flex-col whitespace-nowrap">
                <span className="text-[15px] leading-snug font-semibold">
                  {technicien.prenom}, technicienne
                </span>
                <span className="etiquette text-secondaire">
                  Matricule {technicien.matricule}
                  {site ? ` · ${site}` : ""}
                </span>
              </p>
            </div>
          ) : null}
        </div>
      </div>

      <ol className="grid grid-cols-3 gap-x-6 border-t border-trait pt-4">
        {ECRANS.map((e) => {
          const actif = e.ecran === ecran;
          return (
            <li key={e.ecran} className="group relative flex flex-col">
              <div aria-hidden inert className="pointer-events-none flex justify-start">
                <PhoneFrame hauteur={VIGNETTE} petit>
                  {vignette(e.ecran)}
                </PhoneFrame>
              </div>
              <span
                aria-hidden
                className={cn(
                  "mt-3.5 h-0.5 w-full origin-left transition-[background-color,transform] duration-300",
                  actif ? "bg-vermilion" : "scale-x-[0.14] bg-texte group-hover:scale-x-100",
                )}
              />
              <h3 className={cn("titre mt-2 text-[22px]", actif && "text-vermilion-texte")}>
                {e.titre}
              </h3>
              <p className="mt-1 text-[13px] leading-snug text-secondaire 2xl:text-[14px]">
                {e.texte}
              </p>
              <button
                type="button"
                aria-pressed={actif}
                aria-label={`Montrer l'écran « ${e.titre} » dans le téléphone`}
                onClick={() => onEcran(e.ecran)}
                className="absolute inset-0 cursor-pointer rounded-md"
              />
            </li>
          );
        })}
      </ol>

      <div className="grid gap-x-8 gap-y-4 border-t border-trait pt-4 lg:grid-cols-2">
        {brief.aDemander ? (
          <figure className="flex gap-4">
            <Image
              src="/brand/photos/machine-glacons.webp"
              alt="Une machine à glaçons ouverte, le bac vide (image générée par IA)"
              width={1152}
              height={864}
              sizes="120px"
              className="aspect-[4/3] w-[104px] shrink-0 self-start object-cover ring-1 ring-trait 2xl:w-[132px]"
            />
            <figcaption className="flex min-w-0 flex-col gap-1">
              <span className="etiquette text-vermilion-texte">PROME demande une photo</span>
              <span className="text-[14px] leading-snug">{brief.aDemander.phrase}</span>
              <span className="etiquette font-normal text-secondaire">
                Photo d&apos;exemple, générée par IA. Ici la prise est jouée : l&apos;appareil
                photo n&apos;est pas encore branché.
              </span>
            </figcaption>
          </figure>
        ) : null}
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="etiquette text-vermilion-texte">Le technicien dicte ses réponses</h3>
          <p className="text-[14px] leading-snug">
            Prévu : il répond à voix haute, PROME écrit le rapport et relance quand une réponse
            manque de détail.
          </p>
          <p className="etiquette font-normal text-secondaire">
            Ici la dictée est jouée pour la démonstration : le micro reste fermé.
          </p>
        </div>
      </div>

      <p className="etiquette mt-auto border-t border-trait pt-3 text-secondaire">
        Portraits et photos générés par IA. Personnes fictives.
      </p>
    </aside>
  );
}
