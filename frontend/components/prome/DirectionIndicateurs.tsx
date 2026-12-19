import { enD } from "@/components/prome/anglais-direction";
import { Chiffre } from "@/components/prome/Chiffre";
import { indicateursDirection, limitesDirection } from "@/lib/mocks/decisions";
import { cn } from "@/lib/utils";

/** The figures behind the decision, and what the estimate does not prove. */
export function DirectionIndicateurs({
  className,
  colonnes = false,
}: {
  className?: string;
  /** Side by side on wide screens; stacked otherwise. */
  colonnes?: boolean;
}) {
  return (
    <div className={cn("grid gap-x-10 gap-y-6", colonnes && "lg:grid-cols-[3fr_2fr]", className)}>
      <ul className="flex flex-col">
        {indicateursDirection.map((i) => (
          <li
            key={i.libelle}
            className="flex flex-wrap items-center justify-between gap-x-4 border-t border-trait text-[15px] first:border-t-0"
          >
            <span>{enD(i.libelle)}</span>
            <Chiffre valeur={enD(i.valeur)} source={enD(i.source)} />
          </li>
        ))}
      </ul>
      <section className="flex flex-col gap-2.5">
        <h3 className="etiquette text-secondaire">What the estimate does not prove</h3>
        <ul className="flex flex-col gap-2.5 text-[14px] leading-normal text-secondaire">
          {limitesDirection.map((l) => (
            <li key={l} className="border-l-[3px] border-trait pl-3">
              {enD(l)}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
