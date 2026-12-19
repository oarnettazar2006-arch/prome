import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

type Props = {
  /** Share reached, 0 to 1. */
  part: number;
  /** Share before, 0 to 1. The gap between the two is drawn in the gain colour. */
  avant?: number;
  /** What the bar says, for screen readers: "57 % sans, 71 % avec". */
  libelle: string;
  className?: string;
};

function borne(valeur: number): number {
  return Math.min(1, Math.max(0, valeur));
}

/**
 * A share drawn as flutes: thin vertical ticks, like the glass of the logo.
 * Ink up to the share before, the gain colour up to the share reached, pale after.
 * It is the only kind of progress bar in PROME.
 */
export function Cannelures({ part, avant, libelle, className }: Props) {
  const fin = borne(part);
  const debut = borne(avant ?? part);
  return (
    <span
      role="img"
      aria-label={libelle}
      title={libelle}
      className={cn("cannelures", className)}
      style={{ "--part": Math.max(fin, debut), "--avant": Math.min(fin, debut) } as CSSProperties}
    />
  );
}
