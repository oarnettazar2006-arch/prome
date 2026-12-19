"use client";

import { useState, type CSSProperties } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Pas, TonPas } from "./cheminement-donnees";

const TON: Record<TonPas, { point: string; mot: string }> = {
  lu: { point: "var(--text)", mot: "text-texte" },
  appris: { point: "var(--status-keep)", mot: "text-keep-texte" },
  alerte: { point: "var(--accent-vermilion)", mot: "text-vermilion-texte" },
  choix: { point: "var(--accent-vermilion)", mot: "text-vermilion-texte" },
};

type Props = {
  pas: Pas[];
  /** How many steps PROME has reached so far. Left out: all of them. */
  visibles?: number;
  /** PROME is still working: the thread ends on a pulsing point. */
  enCours?: boolean;
  /** One line under the title: what was measured. */
  bilan?: string;
  className?: string;
};

function Etape({ pas, rang }: { pas: Pas; rang: number }) {
  const [ouvert, setOuvert] = useState(false);
  const details = pas.details ?? [];
  return (
    <li
      className="entre"
      style={{ "--fil-point": TON[pas.ton].point, "--i": Math.min(rang, 6) } as CSSProperties}
    >
      <p className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className={cn("etiquette", TON[pas.ton].mot)}>{pas.titre}</span>
        {pas.meta ? <span className="text-[12px] text-secondaire">{pas.meta}</span> : null}
      </p>
      <p className={cn("text-[15px] leading-snug", pas.ton === "choix" && "font-semibold")}>
        {pas.texte}
      </p>
      {details.length > 0 ? (
        <>
          <button
            type="button"
            aria-expanded={ouvert}
            onClick={() => setOuvert((o) => !o)}
            className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-[13px] font-medium text-secondaire transition-colors duration-150 hover:text-texte"
          >
            {ouvert ? "Masquer" : "Voir ce qu'il a comparé"}
            <ChevronDown
              aria-hidden
              className={cn("size-3.5 transition-transform duration-300", ouvert && "rotate-180")}
            />
          </button>
          <div className="pliant" data-ouvert={ouvert}>
            <div inert={!ouvert}>
              <ul className="flex flex-col gap-3 pb-1">
                {details.map((d) => (
                  <li
                    key={`${d.titre ?? ""}-${d.texte}`}
                    className={cn(
                      "flex flex-col gap-0.5 border-l-[3px] pl-3",
                      d.retenu ? "border-keep" : "border-trait",
                    )}
                  >
                    {d.titre ? (
                      <span className="text-[14px] leading-snug font-semibold">
                        {d.titre}
                        {d.retenu ? <span className="text-keep-texte"> · retenu</span> : null}
                      </span>
                    ) : null}
                    <span className="text-[13px] leading-snug text-secondaire">{d.texte}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </>
      ) : null}
    </li>
  );
}

/**
 * How PROME got there: one line per real step, in order, on a thread.
 * During a call the steps arrive one by one. Afterwards the whole line stays,
 * and each comparison can be opened.
 */
export function Cheminement({ pas, visibles, enCours = false, bilan, className }: Props) {
  const atteints = pas.slice(0, visibles ?? pas.length);
  return (
    <aside aria-label="Comment PROME a réfléchi" className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-col gap-1">
        <h3 className="text-[15px] font-semibold">Comment PROME a réfléchi</h3>
        {bilan ? <p className="text-[13px] leading-snug text-secondaire">{bilan}</p> : null}
      </div>
      {atteints.length === 0 && !enCours ? (
        <p className="text-[14px] leading-snug text-secondaire">
          Chaque étape s&apos;écrira ici, dans l&apos;ordre, avec ce qu&apos;il a lu.
        </p>
      ) : (
        <ol aria-live="polite" className="fil flex flex-col">
          {atteints.map((e, i) => (
            <Etape key={e.cle} pas={e} rang={visibles === undefined ? i : 0} />
          ))}
          {enCours ? (
            <li
              key="en-cours"
              className="animate-pulse"
              style={{ "--fil-point": "var(--accent-vermilion)" } as CSSProperties}
            >
              <p className="etiquette text-vermilion-texte">PROME cherche</p>
            </li>
          ) : null}
        </ol>
      )}
    </aside>
  );
}
