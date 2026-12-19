"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/utils";

type Props = {
  valeur: string;
  /** Where the figure comes from: dataset file, visit number, script. */
  source: string;
  /** Key figure of a recommendation: large, in the text face. */
  cle?: boolean;
  className?: string;
};

/** A figure that shows its source on hover (title) and on click or tap. */
export function Chiffre({ valeur, source, cle = false, className }: Props) {
  const [ouvert, setOuvert] = useState(false);
  const id = useId();
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        title={`Source : ${source}`}
        aria-expanded={ouvert}
        aria-controls={id}
        onClick={() => setOuvert((o) => !o)}
        className={cn(
          "inline-flex min-h-11 items-center rounded-md text-left underline decoration-dotted decoration-1 underline-offset-4",
          cle ? "chiffre-cle" : "font-mono font-medium",
          className,
        )}
      >
        {valeur}
      </button>
      {ouvert ? (
        <span id={id} className="font-mono text-[13px] text-secondaire">
          Source : {source}
        </span>
      ) : null}
    </span>
  );
}
