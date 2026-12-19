import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { ChevronDown } from "lucide-react";
import { Avancement } from "@/components/prome/Avancement";
import { Cannelures } from "@/components/prome/Cannelures";
import { Cheminement } from "@/components/prome/Cheminement";
import { BILAN_DIRECTION, PAS_DIRECTION } from "@/components/prome/cheminement-donnees";
import { Chiffre } from "@/components/prome/Chiffre";
import { Coquille } from "@/components/prome/Coquille";
import { DecisionCard } from "@/components/prome/DecisionCard";
import { MicButton } from "@/components/prome/MicButton";
import { Tete } from "@/components/prome/Tete";
import { jourFr, milliers } from "@/components/prome/depuis-api";
import {
  decisionDirection,
  indicateursDirection,
  limitesDirection,
} from "@/lib/mocks/decisions";
import { decisionDirectionExemple } from "@/lib/mocks/decisions-direction";

export const metadata: Metadata = { title: "PROME · Logistique et direction" };

const { budget, effets, mesures } = decisionDirectionExemple;
const MOTEUR = "réponse du moteur (GET /api/decisions/direction)";
const ANNEE = `année du ${jourFr(mesures.anneeMesure.debut)} au ${jourFr(mesures.anneeMesure.fin)}`;

/** The three figures of the decision. Each one says how it was obtained, and where it comes from. */
const CHIFFRES = [
  {
    valeur: `${Math.round(mesures.demandePresente.taux * 100)}\u00a0%`,
    nature: "Mesuré",
    texte: "des pièces demandées étaient à bord du camion.",
    detail: `${milliers(mesures.demandePresente.servies)} pièces à bord sur ${milliers(mesures.demandePresente.demandes)} demandées`,
    part: mesures.demandePresente.taux,
    source: `${milliers(mesures.demandePresente.servies)} sur ${milliers(mesures.demandePresente.demandes)}, ${ANNEE}, ${MOTEUR}`,
  },
  {
    valeur: milliers(budget.nbCouples),
    nature: "Calculé",
    texte: `pièces à ajouter dans ${budget.nbCamions} camions.`,
    detail: `${milliers(budget.coutHt)}\u00a0€ hors taxes, sur un plafond de ${milliers(budget.plafondHt)}\u00a0€`,
    part: budget.coutHt / budget.plafondHt,
    source: `${budget.nbPieces} références différentes, liste choisie sur l'année 1, plafond de ${milliers(budget.plafondHt)}\u00a0€, ${MOTEUR}`,
  },
  {
    valeur: decisionDirection.gain ?? "",
    nature: "Estimé",
    texte: decisionDirection.gain_detail ?? "",
    detail: `${milliers(effets.avecRuptures.retours)} avec les ruptures de stock, sur ${milliers(effets.ideal.retours)} dans l'idéal`,
    part: effets.avecRuptures.retours / effets.ideal.retours,
    source: decisionDirection.gain_source ?? MOTEUR,
  },
];

// Logistics and management: a banner, three figures, one decision with its line of
// reasoning, then what PROME did on its own. The other figures stay behind
// "Voir les chiffres", never in front.
export default function DirectionPage() {
  // The estimate is already one of the three figures: the card does not repeat it.
  const decision = { ...decisionDirection, gain: undefined };
  return (
    <Coquille
      ici="/direction"
      titre="Direction"
      pour="Logistique et direction · une seule décision"
      simule="Réponse du moteur copiée le 19/12/2026. L'écran ne l'appelle pas encore en direct."
    >
      <main className="flex flex-1 flex-col pb-28">
        {/* Cut from the same sheet as the rail: the two touch without a seam. */}
        <Tete surtitre="Brévane Froid & Cuisine · logistique et direction" titre="Une décision vous attend" />

        {/* Three figures under the head. Each one: what it is, the figure, its share in flutes. */}
        <ul
          className="grid border-b border-trait md:grid-cols-3"
          style={{ "--taille-chiffre": "clamp(56px, 5.6vw, 84px)" } as CSSProperties}
        >
          {CHIFFRES.map((c, i) => (
            <li
              key={c.nature}
              className="flex flex-col gap-1.5 border-t border-trait px-5 pt-5 pb-7 first:border-t-0 md:border-t-0 md:border-l md:px-8 md:first:border-l-0"
            >
              <p className="etiquette text-secondaire">{c.nature}</p>
              <div className="monte" style={{ "--i": i } as CSSProperties}>
                <Chiffre cle valeur={c.valeur} source={c.source} className="no-underline" />
              </div>
              <p className="max-w-[26ch] text-[17px] leading-snug font-medium">{c.texte}</p>
              {/* Pushed to the bottom of the cell: the three bars sit on one line. */}
              <div className="mt-auto flex flex-col gap-1.5 pt-4">
                <Cannelures part={c.part} libelle={c.detail} />
                <p className="text-[13px] text-secondaire">{c.detail}</p>
              </div>
            </li>
          ))}
        </ul>

        {/* The decision and how PROME got there: two panels, one rule between them. */}
        <div className="grid border-b border-trait xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
          <div className="px-5 py-10 md:px-8 md:py-12">
            <DecisionCard decision={decision} />
          </div>
          <Cheminement
            pas={PAS_DIRECTION}
            bilan={BILAN_DIRECTION}
            className="border-t border-trait bg-papier px-5 py-10 md:px-8 xl:border-t-0 xl:border-l"
          />
        </div>

        <div className="flex w-full flex-col gap-12 px-5 py-10 md:px-8 md:py-12">
          <Avancement />

          <details className="group border-t border-trait pt-2">
            <summary className="inline-flex min-h-12 cursor-pointer list-none items-center gap-2 text-[14px] font-medium text-secondaire [&::-webkit-details-marker]:hidden">
              <span className="group-open:hidden">Voir les chiffres</span>
              <span className="hidden group-open:inline">Masquer les chiffres</span>
              <ChevronDown
                aria-hidden
                className="size-4 transition-transform duration-300 group-open:rotate-180"
              />
            </summary>
            <div className="entre grid gap-x-10 gap-y-8 pt-2 lg:grid-cols-[3fr_2fr]">
              <ul className="flex flex-col">
                {indicateursDirection.map((i) => (
                  <li
                    key={i.libelle}
                    className="flex flex-wrap items-center justify-between gap-x-4 border-t border-trait py-1 text-[16px] first:border-t-0"
                  >
                    <span>{i.libelle}</span>
                    <Chiffre valeur={i.valeur} source={i.source} />
                  </li>
                ))}
              </ul>
              <section className="flex flex-col gap-3">
                <h2 className="text-[13px] font-medium text-secondaire">
                  Ce que l&apos;estimation ne prouve pas
                </h2>
                <ul className="flex flex-col gap-3 text-[15px] leading-normal text-secondaire">
                  {limitesDirection.map((l) => (
                    <li key={l} className="border-l-[3px] border-trait pl-4">
                      {l}
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </details>
        </div>
      </main>
      <MicButton />
    </Coquille>
  );
}
