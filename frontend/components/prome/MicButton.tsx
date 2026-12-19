"use client";

import { useState } from "react";
import { Mic } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  /** Floating in the corner of the space (default), or in the flow of the page. */
  flottant?: boolean;
  /** Lifts the button above a bar fixed to the bottom of the screen. */
  auDessusDeLaBarre?: boolean;
  /** Phone screens: a round button, the label stays for screen readers. */
  compact?: boolean;
};

/** "Dis ce que tu veux faire": always within reach. PROME answers with a decision, never a chat. */
export function MicButton({
  flottant = true,
  auDessusDeLaBarre = false,
  compact = false,
}: Props) {
  const [ouvert, setOuvert] = useState(false);
  return (
    <div
      className={cn(
        "flex flex-col items-end gap-2",
        flottant && "fixed right-4 z-40 sm:right-6",
        flottant && (auDessusDeLaBarre ? "bottom-28" : "bottom-4 sm:bottom-6"),
      )}
    >
      {ouvert ? (
        <p
          role="status"
          className="max-w-72 rounded-lg border border-trait bg-surface p-3 text-[14px] text-texte"
        >
          Le micro sera branché au moteur. PROME répondra par une décision, jamais par une
          conversation.
        </p>
      ) : null}
      <button
        type="button"
        aria-pressed={ouvert}
        onClick={() => setOuvert((o) => !o)}
        className={cn(
          "inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-vermilion text-[16px] font-semibold text-ink shadow-[0_0_0_6px_var(--accent-vermilion-glow)]",
          compact ? "size-14" : "px-5",
        )}
      >
        <Mic aria-hidden className="size-5" />
        <span className={cn(compact && "sr-only")}>Dis ce que tu veux faire</span>
      </button>
    </div>
  );
}
