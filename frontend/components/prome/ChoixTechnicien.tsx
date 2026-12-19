"use client";

import type { OptionTechnicien } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { en } from "./anglais";
import { LIBELLE_OPTION } from "./cheminement-donnees";
import { Portrait } from "./Portrait";

type Props = {
  options: OptionTechnicien[];
  choisie: OptionTechnicien;
  onChoisir: (option: OptionTechnicien) => void;
  /** Once the human has decided, the list only tells who was picked. */
  fige?: boolean;
};

/** Who could go, each for a different reason. PROME advises one, the planner picks. */
export function ChoixTechnicien({ options, choisie, onChoisir, fige = false }: Props) {
  if (options.length < 2) return null;
  return (
    <fieldset disabled={fige} className="flex flex-col">
      <legend className="etiquette pb-2 text-secondaire">
        {options.length} people possible, your choice
      </legend>
      {options.map((o) => {
        const actif = o === choisie;
        const { prenom, matricule } = o.techniciens[0];
        return (
          <label
            key={o.type}
            className={cn(
              "flex min-h-[68px] items-center gap-3.5 border-t border-l-[3px] border-t-trait py-2.5 pr-3 pl-3.5 transition-colors duration-200 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-vermilion",
              actif ? "border-l-ink bg-papier" : "border-l-transparent",
              fige ? "opacity-70" : "cursor-pointer",
            )}
          >
            <input
              type="radio"
              name="technicien"
              value={matricule}
              checked={actif}
              onChange={() => onChoisir(o)}
              className="sr-only"
            />
            <Portrait prenom={prenom} className="text-[46px]" />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-[17px] leading-tight font-semibold">
                {prenom}
                <span className="font-normal text-secondaire"> · {LIBELLE_OPTION[o.type]}</span>
              </span>
              <span className="text-[14px] leading-snug text-secondaire">{en(o.raisons[0])}</span>
            </span>
            {o.conseille ? (
              <span className="etiquette shrink-0 text-vermilion-texte">Advised</span>
            ) : null}
          </label>
        );
      })}
    </fieldset>
  );
}
