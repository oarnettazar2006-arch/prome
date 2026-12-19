import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Picto, type PictoId } from "./Embleme";

type Temps = {
  verbe: string;
  /** Who acts, and on what: one short line. */
  quoi: string;
  picto: PictoId;
};

/** The loop of PROME, in the order it happens on one call. */
const TEMPS: Temps[] = [
  { verbe: "Listen", quoi: "PROME follows the call, word by word.", picto: "onde" },
  { verbe: "Suggest", quoi: "The part, the technician, and the proof.", picto: "piece" },
  { verbe: "Decide", quoi: "You: accept, edit or decline.", picto: "contrat" },
  // True of the engine (docs/API.md, POST /api/decisions): a correction becomes a rule,
  // tested on the history, then kept or rejected. Nothing here says the decision was saved.
  { verbe: "Learn", quoi: "A rule is used only after a test on the history.", picto: "historique" },
];

type Props = {
  /** The step PROME is on: 0 to 3. -1 before anything starts. */
  temps: number;
  className?: string;
};

/**
 * The loop, always on screen, as one thin band: listen, propose, decide, learn.
 * The line on top fills as the call goes on, so nobody wonders what PROME is doing,
 * or what comes next. The state of each step is also written for screen readers,
 * never colour alone. The last step leads to the journal: the rules tested, kept or rejected.
 */
export function Boucle({ temps, className }: Props) {
  return (
    <ol
      aria-label="The loop of PROME"
      className={cn("grid shrink-0 grid-cols-4 border-b border-trait", className)}
    >
      {TEMPS.map((t, i) => {
        const etat = i < temps ? "fait" : i === temps ? "ici" : "apres";
        const dernier = i === TEMPS.length - 1;
        return (
          <li
            key={t.verbe}
            aria-current={etat === "ici" ? "step" : undefined}
            className={cn(
              "relative flex min-h-12 min-w-0 items-center gap-2 overflow-hidden border-l border-trait px-2.5 first:border-l-0 sm:px-4 md:gap-2.5 md:px-5",
              etat === "ici" && "bg-papier",
            )}
          >
            {/* The line on top: ink once done, ember while it happens. */}
            <span
              aria-hidden
              className={cn(
                "absolute top-0 left-0 h-[3px] transition-[width,background-color] duration-700 ease-out",
                etat === "apres" ? "w-0" : "w-full",
                etat === "ici" ? "bg-vermilion" : "bg-ink",
              )}
            />
            <span
              className={cn(
                "etiquette shrink-0 tabular-nums transition-colors duration-500",
                etat === "ici" ? "text-vermilion-texte" : "text-secondaire",
              )}
            >
              {i + 1}
              <span className="sr-only">
                {etat === "fait" ? ", done" : etat === "ici" ? ", in progress" : ", to come"}
              </span>
            </span>
            <Picto
              id={t.picto}
              className={cn(
                "hidden shrink-0 text-[18px] transition-colors duration-500 sm:block",
                etat === "apres" ? "text-secondaire" : "text-ink",
              )}
            />
            <span
              className={cn(
                "titre shrink-0 text-[15px] transition-colors duration-500 sm:text-[18px]",
                etat === "apres" ? "text-secondaire" : "text-ink",
              )}
            >
              {t.verbe}
            </span>
            {/* Once the human has decided, the last step opens the journal.
                The whole cell is the link. */}
            {dernier && etat === "ici" ? (
              <Link
                href="/journal"
                className="entre ml-auto inline-flex min-w-0 items-center gap-1.5 text-[13px] font-semibold text-vermilion-texte underline decoration-1 underline-offset-4 after:absolute after:inset-0"
              >
                <span className="truncate">
                  See<span className="max-xl:sr-only"> the tested rules</span>
                </span>
                <ArrowRight aria-hidden className="size-3.5 shrink-0" />
              </Link>
            ) : (
              <span
                className={cn(
                  "hidden min-w-0 truncate text-[13px] text-secondaire lg:block",
                  dernier && etat === "fait" && "text-texte",
                )}
                title={t.quoi}
              >
                {t.quoi}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
