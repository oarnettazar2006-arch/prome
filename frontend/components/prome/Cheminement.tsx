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
  /** The step that has just arrived, while PROME is still working. */
  fraiche: boolean;
  ouvert: boolean;
  onBasculer: () => void;
};

function Etape({ pas, rang, suite, fraiche, ouvert, onBasculer }: EtapeProps) {
  const id = useId();
  const details = pas.details ?? [];
  const cliquable = details.length > 0;
  const conclusion = pas.ton === "choix";
  // When PROME marked one option as kept, the others step back.
  const unRetenu = details.some((d) => d.retenu);

  const ligne = (
    <>
      <span
        aria-hidden
        className={cn(
          "relative z-10 grid size-8 shrink-0 place-items-center rounded-full text-[17px] ring-1 transition-transform duration-200 group-hover:scale-110 group-active:scale-95",
          TON[pas.ton].rond,
          fraiche && !conclusion && "bg-vermilion/10 text-vermilion-texte ring-2 ring-vermilion",
        )}
      >
        {conclusion || !pas.picto ? <Embleme /> : <Picto id={pas.picto} />}
      </span>
      <span
        className={cn(
          "flex min-w-0 flex-1 flex-col gap-0.5",
          conclusion
            ? "rounded-r-xl border-l-[3px] border-vermilion bg-black/[0.045] px-3.5 py-3"
            : "pt-1",
        )}
      >
        <span className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span
            className={cn(
              conclusion ? "etiquette" : "text-[15.5px] leading-snug font-semibold",
              TON[pas.ton].mot,
            )}
          >
            {pas.titre}
          </span>
          {pas.meta ? (
            <span className="text-[12px] whitespace-nowrap text-secondaire tabular-nums">
              {pas.meta}
            </span>
          ) : null}
        </span>
        <span
          className={cn(
            conclusion
              ? cn(
                  "leading-snug font-semibold text-texte",
                  // A long conclusion in a narrow column: one size down, so it stays a block.
                  pas.texte.length > 110 ? "text-[16px]" : "text-[18px]",
                )
              : "text-[15px] leading-snug text-secondaire",
          )}
        >
          {pas.texte}
        </span>
        {cliquable ? (
          <span className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-medium text-texte">
            {ouvert
              ? "Refermer"
              : unRetenu
                ? `Voir les ${details.length} options comparées`
                : `Voir le détail (${details.length})`}
            <ChevronDown
              aria-hidden
              className={cn("size-3.5 transition-transform duration-300", ouvert && "rotate-180")}
            />
          </span>
        ) : null}
      </span>
    </>
  );

  return (
    <li
      className={cn(
        "entre relative",
        // The thread: one line from this round down to the next one.
        suite && "before:absolute before:top-10 before:-bottom-2 before:left-4 before:w-px before:bg-trait",
      )}
      style={{ "--i": Math.min(rang, 6) } as CSSProperties}
    >
      {cliquable ? (
        <button
          type="button"
          aria-expanded={ouvert}
          aria-controls={id}
          onClick={onBasculer}
          className={cn(
            "group -mx-2 flex min-h-11 w-[calc(100%+1rem)] items-start gap-3 rounded-xl px-2 py-2 text-left transition-colors duration-150 hover:bg-black/[0.04]",
            ouvert && "bg-black/[0.04]",
          )}
        >
          {ligne}
        </button>
      ) : (
        <div className="flex min-h-11 items-start gap-3 py-2">{ligne}</div>
      )}

      {cliquable ? (
        <div id={id} className="pliant" data-ouvert={ouvert}>
          <div inert={!ouvert}>
            <ul className="flex flex-col gap-2.5 pt-1 pb-3 pl-11">
              {details.map((d, k) => (
                <li
                  key={`${d.titre ?? ""}-${d.texte}`}
                  className={cn(
                    "flex flex-col gap-0.5 border-l-[3px] py-0.5 pl-3",
                    ouvert && "entre",
                    d.retenu ? "border-keep" : "border-trait",
                    unRetenu && !d.retenu && "opacity-60",
                  )}
                  style={{ "--i": k + 1 } as CSSProperties}
                >
                  {d.titre ? (
                    <span className="text-[14.5px] leading-snug font-semibold">
                      {d.titre}
                      {d.retenu ? <span className="text-keep-texte"> · retenu</span> : null}
                    </span>
                  ) : null}
                  <span
                    className={cn(
                      "text-[13.5px] leading-snug",
                      d.titre ? "text-secondaire" : "text-texte",
                    )}
                  >
                    {d.texte}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </li>
  );
}

/**
 * How PROME got there, as a line of thought: one row per real step, in order,
 * each with its pictogram on a thread. During a call the steps arrive one by
 * one. Afterwards the whole line stays: a step that compared things opens on a
 * click, one at a time, and the last step is the conclusion.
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
    <aside aria-label="Comment PROME a réfléchi" className={cn("flex flex-col gap-5", className)}>
      <header className="flex items-start gap-3">
        <Embleme
          mouvement={enCours ? "vivant" : "fixe"}
          className={cn("mt-0.5 shrink-0 text-[32px]", enCours && "text-vermilion-texte")}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
            <h3 className="titre text-[23px]">
              {enCours ? "PROME réfléchit" : "Comment PROME a réfléchi"}
            </h3>
            <p className="etiquette whitespace-nowrap text-secondaire tabular-nums">{compteur}</p>
          </div>
          {bilan ? <p className="text-[13px] leading-snug text-secondaire">{bilan}</p> : null}
        </div>
      </header>

      {atteints.length === 0 && !enCours ? (
        <p className="text-[15px] leading-snug text-secondaire">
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
            <li key="en-cours" className="flex min-h-11 items-center gap-3 py-2">
              <span
                aria-hidden
                className="grid size-8 shrink-0 place-items-center rounded-full bg-vermilion text-[19px] text-white ring-1 ring-vermilion"
              >
                <Embleme mouvement="vivant" />
              </span>
              <p className="animate-pulse text-[15.5px] font-semibold text-vermilion-texte">
                PROME cherche
              </p>
            </li>
          ) : null}
        </ol>
      )}
    </aside>
  );
}
