import Link from "next/link";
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
  { verbe: "Écouter", quoi: "PROME suit l'appel, mot après mot.", picto: "onde" },
  { verbe: "Proposer", quoi: "La pièce, le technicien, et la preuve.", picto: "piece" },
  { verbe: "Décider", quoi: "Toi : accepter, modifier ou refuser.", picto: "contrat" },
  { verbe: "Apprendre", quoi: "PROME retient ta décision pour la suite.", picto: "historique" },
];

type Props = {
  /** The step PROME is on: 0 to 3. -1 before anything starts. */
  temps: number;
  className?: string;
};

/**
 * The loop, always on screen: listen, propose, decide, learn. The line on top fills
 * as the call goes on, so nobody wonders what PROME is doing, or what comes next.
 * The state of each step is also written for screen readers, never colour alone.
 */
export function Boucle({ temps, className }: Props) {
  return (
    <ol
      aria-label="La boucle de PROME"
      className={cn("grid grid-cols-4 border-b border-trait", className)}
    >
      {TEMPS.map((t, i) => {
        const etat = i < temps ? "fait" : i === temps ? "ici" : "apres";
        const dernier = i === TEMPS.length - 1;
        return (
          <li
            key={t.verbe}
            aria-current={etat === "ici" ? "step" : undefined}
            className="relative flex min-w-0 flex-col gap-1 border-l border-trait px-3 py-3 first:border-l-0 sm:px-5 sm:py-3.5 md:px-6"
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
                "etiquette transition-colors duration-500",
                etat === "ici" ? "text-vermilion-texte" : "text-secondaire",
              )}
            >
              {i + 1}
              <span className="max-sm:sr-only">
                {etat === "fait" ? " · fait" : etat === "ici" ? " · en cours" : " · à venir"}
              </span>
            </span>
            <span
              className={cn(
                "flex items-center gap-2 transition-colors duration-500",
                etat === "apres" ? "text-secondaire" : "text-ink",
              )}
            >
              <Picto id={t.picto} className="hidden shrink-0 text-[20px] sm:block" />
              <span className="titre truncate text-[16px] sm:text-[21px]">{t.verbe}</span>
            </span>
            {/* Once the human has decided, the last step opens what PROME has learnt.
                The whole cell is the link. */}
            {dernier && etat === "ici" ? (
              <Link
                href="/journal"
                className="entre text-[13px] leading-snug font-semibold text-vermilion-texte underline decoration-1 underline-offset-4 after:absolute after:inset-0"
              >
                Voir<span className="max-md:sr-only"> ce que PROME a appris</span>
              </Link>
            ) : (
              <span className="hidden text-[13px] leading-snug text-secondaire md:block">
                {t.quoi}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
