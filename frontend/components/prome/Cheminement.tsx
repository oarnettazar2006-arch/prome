"use client";

import { useId, useState, type CSSProperties } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Pas, TonPas } from "./cheminement-donnees";
import { Embleme, Picto } from "./Embleme";

/** Each tone: the round that holds the pictogram, and the word of the step. */
const TON: Record<TonPas, { rond: string; mot: string }> = {
  lu: { rond: "bg-surface text-texte ring-trait", mot: "text-texte" },
  appris: { rond: "bg-keep/10 text-keep-texte ring-keep/45", mot: "text-keep-texte" },
  alerte: {
    rond: "bg-vermilion/10 text-vermilion-texte ring-vermilion/45",
    mot: "text-vermilion-texte",
  },
  choix: { rond: "bg-vermilion text-white ring-vermilion", mot: "text-vermilion-texte" },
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

type EtapeProps = {
  pas: Pas;
  rang: number;
  /** The thread goes on under this step. */
  suite: boolean;
  /** The step that has just arrived, while PROME is still working: it stays open. */
  fraiche: boolean;
  ouvert: boolean;
  onBasculer: () => void;
};

function Etape({ pas, rang, suite, fraiche, ouvert, onBasculer }: EtapeProps) {
  const id = useId();
  const details = pas.details ?? [];
  const conclusion = pas.ton === "choix";
  // The conclusion is always readable: only its details wait behind the click.
  const cache = conclusion ? details.length > 0 : details.length > 0 || pas.texte !== "";
  const deplie = ouvert || fraiche;
  // When PROME marked one option as kept, the others step back.
  const unRetenu = details.some((d) => d.retenu);

  const ligne = (
    <>
      <span
        aria-hidden
        className={cn(
          "relative z-10 grid size-7 shrink-0 place-items-center rounded-full text-[15px] ring-1 transition-transform duration-200 group-hover:scale-110 group-active:scale-95",
          TON[pas.ton].rond,
          fraiche && !conclusion && "bg-vermilion/10 text-vermilion-texte ring-2 ring-vermilion",
        )}
      >
        {conclusion || !pas.picto ? <Embleme /> : <Picto id={pas.picto} />}
      </span>
      <span
        className={cn(
          "min-w-0 flex-1 truncate",
          conclusion ? "etiquette" : "text-[14px] font-semibold",
          TON[pas.ton].mot,
        )}
      >
        {pas.titre}
      </span>
      {pas.meta ? (
        <span className="max-w-[45%] shrink-0 truncate text-[12px] text-secondaire tabular-nums">
          {pas.meta}
        </span>
      ) : null}
      {cache ? (
        <ChevronDown
          aria-hidden
          className={cn(
            "size-3.5 shrink-0 text-secondaire transition-transform duration-300",
            deplie && "rotate-180",
          )}
        />
      ) : null}
    </>
  );

  return (
    <li
      className={cn(
        "entre relative",
        // The thread: one line from this round down to the next one.
        suite && "before:absolute before:top-9 before:-bottom-1 before:left-[13.5px] before:w-px before:bg-trait",
      )}
      style={{ "--i": Math.min(rang, 6) } as CSSProperties}
    >
      {cache ? (
        <button
          type="button"
          aria-expanded={deplie}
          aria-controls={id}
          onClick={onBasculer}
          className={cn(
            "group -mx-1.5 flex min-h-11 w-[calc(100%+0.75rem)] items-center gap-2.5 rounded-lg px-1.5 text-left transition-colors duration-150 hover:bg-black/[0.04]",
            ouvert && "bg-black/[0.04]",
          )}
        >
          {ligne}
        </button>
      ) : (
        <div className="flex min-h-11 items-center gap-2.5">{ligne}</div>
      )}

      {conclusion ? (
        <p
          className={cn(
            "mb-1 ml-[38px] border-l-[3px] border-vermilion pl-3 leading-snug font-semibold text-texte",
            pas.texte.length > 110 ? "text-[14.5px]" : "text-[16px]",
          )}
        >
          {pas.texte}
        </p>
      ) : null}

      {cache ? (
        <div id={id} className="pliant" data-ouvert={deplie}>
          <div inert={!deplie}>
            <div className="flex flex-col gap-2 pt-0.5 pb-2.5 pl-[38px]">
              {!conclusion && pas.texte ? (
                <p className="text-[13.5px] leading-snug text-secondaire">{pas.texte}</p>
              ) : null}
              {details.length > 0 ? (
                <ul className="flex flex-col gap-2">
                  {details.map((d, k) => (
                    <li
                      key={`${d.titre ?? ""}-${d.texte}`}
                      className={cn(
                        "flex flex-col gap-0.5 border-l-[3px] py-0.5 pl-3",
                        deplie && "entre",
                        d.retenu ? "border-keep" : "border-trait",
                        unRetenu && !d.retenu && "opacity-60",
                      )}
                      style={{ "--i": k + 1 } as CSSProperties}
                    >
                      {d.titre ? (
                        <span className="text-[13.5px] leading-snug font-semibold">
                          {d.titre}
                          {d.retenu ? <span className="text-keep-texte"> · retenu</span> : null}
                        </span>
                      ) : null}
                      <span
                        className={cn(
                          "text-[13px] leading-snug",
                          d.titre ? "text-secondaire" : "text-texte",
                        )}
                      >
                        {d.texte}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </li>
  );
}

/**
 * How PROME got there, as a compact line of thought: one row per real step, in
 * order, each with its pictogram on a thread. A closed step is one line: picto,
 * title, short measure. Its text and what it compared open on a click, one step
 * at a time. During a call the step that has just arrived stays open. The last
 * step is the conclusion, readable without a click.
 */
export function Cheminement({ pas, visibles, enCours = false, bilan, className }: Props) {
  const [ouverte, setOuverte] = useState<string | null>(null);
  const atteints = pas.slice(0, visibles ?? pas.length);
  const enDirect = visibles !== undefined;
  const compteur =
    enDirect && atteints.length < pas.length
      ? `${atteints.length} sur ${pas.length}`
      : `${pas.length} étape${pas.length > 1 ? "s" : ""}`;

  return (
    <aside aria-label="Comment PROME a réfléchi" className={cn("flex flex-col gap-3", className)}>
      <header className="flex items-start gap-2.5">
        <Embleme
          mouvement={enCours ? "vivant" : "fixe"}
          className={cn("mt-0.5 shrink-0 text-[24px]", enCours && "text-vermilion-texte")}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
            <h3 className="titre text-[19px]">
              {enCours ? "PROME réfléchit" : "Comment PROME a réfléchi"}
            </h3>
            <p className="etiquette whitespace-nowrap text-secondaire tabular-nums">{compteur}</p>
          </div>
          {bilan ? <p className="text-[12.5px] leading-snug text-secondaire">{bilan}</p> : null}
        </div>
      </header>

      {atteints.length === 0 && !enCours ? (
        <p className="text-[14px] leading-snug text-secondaire">
          Chaque étape s&apos;écrira ici, dans l&apos;ordre, avec ce qu&apos;il a lu.
        </p>
      ) : (
        <ol aria-live="polite" className="flex flex-col">
          {atteints.map((e, i) => (
            <Etape
              key={e.cle}
              pas={e}
              rang={enDirect ? 0 : i}
              suite={i < atteints.length - 1 || enCours}
              fraiche={enCours && i === atteints.length - 1}
              ouvert={ouverte === e.cle}
              onBasculer={() => setOuverte(ouverte === e.cle ? null : e.cle)}
            />
          ))}
          {enCours ? (
            <li key="en-cours" className="flex min-h-11 items-center gap-2.5">
              <span
                aria-hidden
                className="grid size-7 shrink-0 place-items-center rounded-full bg-vermilion text-[16px] text-white ring-1 ring-vermilion"
              >
                <Embleme mouvement="vivant" />
              </span>
              <p className="animate-pulse text-[14px] font-semibold text-vermilion-texte">
                PROME cherche
              </p>
            </li>
          ) : null}
        </ol>
      )}
    </aside>
  );
}
