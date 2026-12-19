import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Height of the big phone on a computer: what the window leaves, 780 px at most. */
const GRAND = "min(780px, calc(100dvh - 128px))";

/** A button on the edge of the phone. */
const TRANCHE = "absolute hidden w-[3px] bg-[#1c1d20] md:block";

type Props = {
  /**
   * Height of the phone on a computer, as a CSS length. The phone is drawn at
   * its real size (390 by 844 points) and scaled to this height.
   */
  hauteur?: string;
  /** A thumbnail: no shadow on the table. */
  petit?: boolean;
  children: ReactNode;
};

/**
 * The technician space is a phone app. On a real phone it fills the screen and
 * this frame adds nothing. On a computer it sits in a phone drawn at its real
 * size, then scaled to fit: the app inside keeps the width it has in the hand.
 * The scale is a plain number: `tan(atan2(a, b))` divides one length by another.
 * The screen carries a transform: it is the anchor of anything `fixed` inside
 * (the big bottom button, the mic), so they stay in the phone.
 */
export function PhoneFrame({ hauteur = GRAND, petit = false, children }: Props) {
  return (
    <div
      className="relative w-full md:h-[calc(864px*var(--s))] md:w-[calc(410px*var(--s))] md:shrink-0"
      style={{ "--s": `tan(atan2(${hauteur}, 864px))` } as CSSProperties}
    >
      {/* The shadow on the table. */}
      {petit ? null : (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-[7%] -bottom-4 hidden h-9 rounded-[50%] bg-ink/40 blur-xl md:block"
        />
      )}
      <div
        className={cn(
          "md:absolute md:top-0 md:left-0 md:h-[864px] md:w-[410px] md:origin-top-left md:[transform:scale(var(--s))] md:rounded-[58px] md:bg-[#0b0b0c] md:p-[10px]",
          petit
            ? "md:shadow-[inset_0_0_0_2px_#55565c,inset_0_0_0_5px_#16171a]"
            : "md:shadow-[inset_0_0_0_1.5px_#55565c,inset_0_0_0_4px_#16171a,0_34px_60px_-30px_rgba(17,18,20,0.55)]",
        )}
      >
        <span aria-hidden className={`${TRANCHE} top-[128px] -left-[3px] h-[26px] rounded-l-[2px]`} />
        <span aria-hidden className={`${TRANCHE} top-[186px] -left-[3px] h-[52px] rounded-l-[2px]`} />
        <span aria-hidden className={`${TRANCHE} top-[250px] -left-[3px] h-[52px] rounded-l-[2px]`} />
        <span aria-hidden className={`${TRANCHE} top-[214px] -right-[3px] h-[84px] rounded-r-[2px]`} />

        <div className="relative bg-fond md:h-full md:overflow-hidden md:rounded-[48px] md:[transform:translateZ(0)]">
          {/* The island, on the band of material of the app. */}
          <span
            aria-hidden
            className="pointer-events-none absolute top-[11px] left-1/2 z-50 hidden h-[32px] w-[112px] -translate-x-1/2 rounded-full bg-black md:block"
          />
          <div className="flex min-h-dvh flex-col md:h-full md:min-h-0 md:overflow-y-auto md:[scrollbar-width:none] md:[&::-webkit-scrollbar]:hidden">
            {children}
          </div>
          {/* The home bar. */}
          <span
            aria-hidden
            className="pointer-events-none absolute bottom-[6px] left-1/2 z-50 hidden h-[4px] w-[128px] -translate-x-1/2 rounded-full bg-ink/85 md:block"
          />
        </div>
      </div>
    </div>
  );
}
