import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Embleme } from "./Embleme";

type Props = {
  /** Small line above the title: where we are, or for whom. */
  surtitre: string;
  /** The big line of the screen, in capitals. */
  titre: ReactNode;
  /** Optional block on the right of the title (a figure, a portrait). */
  aDroite?: ReactNode;
  className?: string;
};

/**
 * The head of a computer screen: a tall band cut from the same sheet as the
 * rail, the watermark of the knot, one small line and one big title.
 * Every screen inside `Coquille` opens with it, so they all start the same way.
 */
export function Tete({ surtitre, titre, aDroite, className }: Props) {
  return (
    <div
      className={cn(
        "bande flex min-h-52 items-end justify-between gap-8 overflow-hidden px-5 py-7 md:min-h-[300px] md:px-8 md:py-9",
        className,
      )}
      style={{ "--bande-x": "var(--rail)", "--bande-y": "65px" } as CSSProperties}
    >
      <Embleme className="emb-filigrane top-1/2 -right-16 -mt-60 text-[480px]" />
      <div className="flex min-w-0 flex-col gap-2">
        <p className="etiquette opacity-90">{surtitre}</p>
        <h2 className="titre monte max-w-[15em] text-[clamp(40px,5.4vw,80px)]">{titre}</h2>
      </div>
      {aDroite ? <div className="hidden shrink-0 md:block">{aDroite}</div> : null}
    </div>
  );
}
