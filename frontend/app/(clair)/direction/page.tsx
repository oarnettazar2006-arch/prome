import type { Metadata } from "next";
import { BandeauRole, BandeauSimule } from "@/components/prome/Bandeaux";
import { Chiffre } from "@/components/prome/Chiffre";
import { DecisionCard } from "@/components/prome/DecisionCard";
import { MicButton } from "@/components/prome/MicButton";
import {
  decisionDirection,
  indicateursDirection,
  limitesDirection,
} from "@/lib/mocks/decisions";

export const metadata: Metadata = { title: "PROME · Logistique et direction" };

// Logistics and management: one large decision, centred. The global figures
// stay behind "Voir les chiffres", never in front.
export default function DirectionPage() {
  return (
    <>
      <BandeauSimule detail="Réponse du moteur copiée le 19/12/2026. L'écran ne l'appelle pas encore en direct." />
      <BandeauRole titre="Logistique et direction" pour="Une seule décision" />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8 pb-28 sm:px-8">
        <h1 className="text-[28px] leading-tight font-bold sm:text-[32px]">
          Une décision vous attend
        </h1>
        <DecisionCard decision={decisionDirection} />

        <details className="group">
          <summary className="inline-flex min-h-12 cursor-pointer list-none items-center rounded-lg border border-texte px-5 text-[16px] font-semibold [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">Voir les chiffres</span>
            <span className="hidden group-open:inline">Masquer les chiffres</span>
          </summary>
          <ul className="mt-4 flex flex-col rounded-xl border border-trait bg-surface px-5">
            {indicateursDirection.map((i) => (
              <li
                key={i.libelle}
                className="flex flex-wrap items-center justify-between gap-x-4 border-t border-trait py-2 text-[16px] first:border-t-0"
              >
                <span>{i.libelle}</span>
                <Chiffre valeur={i.valeur} source={i.source} />
              </li>
            ))}
          </ul>
          <h2 className="mt-6 text-[18px] font-bold">Ce que l&apos;estimation ne prouve pas</h2>
          <ul className="mt-2 flex list-disc flex-col gap-2 pl-5 text-[16px] leading-normal">
            {limitesDirection.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </details>
      </main>
      <MicButton />
    </>
  );
}
