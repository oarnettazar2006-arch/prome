"use client";

import { Fragment, useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Picto, type PictoId } from "./Embleme";
import styles from "./Capot.module.css";

export type EtapeCapot = {
  id: string;
  picto: PictoId;
  /** One word or two, shown closed. */
  mot: string;
  /** A short count, shown closed. */
  compte: string;
  /** The explanation, its figures and its sources, shown open. */
  panneau: ReactNode;
};

/**
 * The steps of PROME, joined by arrows. A step opens its detail under the row.
 * Only one detail is open at a time, so the page does not grow.
 */
export function CapotSchema({ etapes, ouverte }: { etapes: EtapeCapot[]; ouverte?: string }) {
  const [active, setActive] = useState<string | null>(ouverte ?? null);
  return (
    <div className="flex flex-col">
      <ol aria-label="How PROME works, step by step" className="flex flex-col md:flex-row md:items-stretch">
        {etapes.map((e, i) => {
          const ouvert = active === e.id;
          return (
            <Fragment key={e.id}>
              {i > 0 ? (
                <li aria-hidden className="flex items-center justify-center text-secondaire md:px-1">
                  <ChevronDown className="size-4 md:hidden" />
                  <ChevronRight className="hidden size-5 md:block" />
                </li>
              ) : null}
              <li className="md:flex-1">
                <button
                  type="button"
                  aria-expanded={ouvert}
                  aria-controls={`capot-${e.id}`}
                  onClick={() => setActive(ouvert ? null : e.id)}
                  className={cn(
                    "group relative flex min-h-14 w-full items-center gap-3 border-t border-trait px-1 py-3 text-left transition-colors duration-200 md:h-full md:flex-col md:items-start md:gap-2 md:border-t-0 md:px-3 md:pt-3 md:pb-4",
                    ouvert ? "text-texte" : "text-secondaire hover:text-texte",
                  )}
                >
                  <span className="font-mono text-[12px] md:hidden">{String(i + 1).padStart(2, "0")}</span>
                  <Picto
                    id={e.picto}
                    className={cn(
                      "size-8 shrink-0 transition-colors duration-200 md:size-11",
                      ouvert ? "text-vermilion" : "text-current",
                    )}
                  />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="titre text-[22px] md:text-[26px]">{e.mot}</span>
                    <span className="etiquette">{e.compte}</span>
                  </span>
                  <ChevronDown
                    aria-hidden
                    className={cn(
                      "size-4 shrink-0 transition-transform duration-300 md:absolute md:top-4 md:right-3",
                      ouvert && "rotate-180",
                    )}
                  />
                  <span
                    aria-hidden
                    data-actif={ouvert}
                    className={cn(styles.fil, "absolute inset-x-0 bottom-0 h-[3px] bg-vermilion")}
                  />
                </button>
              </li>
            </Fragment>
          );
        })}
      </ol>
      <div className="border-t border-trait">
        {etapes.map((e) => {
          const ouvert = active === e.id;
          return (
            <div
              key={e.id}
              id={`capot-${e.id}`}
              role="region"
              aria-label={e.mot}
              className="pliant"
              data-ouvert={ouvert}
              inert={!ouvert}
            >
              <div>
                <div className={cn(ouvert && styles.ouvre, "pt-6 pb-2")}>{e.panneau}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
