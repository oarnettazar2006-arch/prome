"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";

/** Sits the exam again in front of the reader: the server computes the page once more. */
export function RefaireExamen() {
  const router = useRouter();
  const [enCours, lancer] = useTransition();
  return (
    <button
      type="button"
      disabled={enCours}
      onClick={() => lancer(() => router.refresh())}
      className="inline-flex min-h-12 items-center gap-2.5 rounded-xl border-[1.5px] border-texte px-5 text-[16px] font-semibold transition-transform duration-150 active:scale-[0.97] disabled:opacity-60"
    >
      <RotateCw aria-hidden className={cn("size-4", enCours && "motion-safe:animate-spin")} />
      {enCours ? "Examen en cours" : "Refaire l'examen"}
    </button>
  );
}
