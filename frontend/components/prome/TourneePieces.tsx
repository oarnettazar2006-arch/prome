"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Picto, type PictoId } from "./Embleme";

// Small pieces shared by the blocks of the technician's day.

/** The big button of a block: ink, 56 px at least. */
export const BOUTON =
  "inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl bg-ink px-5 text-[17px] font-semibold text-frost transition-transform duration-150 active:scale-[0.98] disabled:opacity-50";
/** A second action, as easy to touch. */
export const BOUTON_CLAIR =
  "inline-flex min-h-12 items-center justify-center gap-2.5 rounded-xl border-[1.5px] border-texte px-4 text-[15px] font-semibold transition-transform duration-150 active:scale-[0.98] disabled:opacity-50";
export const CHAMP = "min-h-12 w-full rounded-lg border border-input bg-transparent px-3 text-[16px]";

/** One block of the day: a pictogram, a title, and what it is for. */
export function Bloc({
  picto,
  titre,
  aide,
  children,
}: {
  picto: PictoId;
  titre: string;
  aide?: string;
  children: ReactNode;
}) {
  return (
    <section aria-label={titre} className="flex flex-col gap-3 border-t border-trait px-5 py-5">
      <header className="flex items-start gap-3">
        <Picto id={picto} className="mt-0.5 shrink-0 text-[24px]" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="titre text-[23px]">{titre}</h2>
          {aide ? <p className="text-[13px] leading-snug text-secondaire">{aide}</p> : null}
        </div>
      </header>
      {children}
    </section>
  );
}

/** Minus, the count, plus. 44 px targets: gloves are allowed. */
export function Compteur({
  nom,
  valeur,
  onChange,
  max,
}: {
  nom: string;
  valeur: number;
  onChange: (suivante: number) => void;
  max?: number;
}) {
  const touche = "grid size-11 place-items-center rounded-full text-[22px] leading-none disabled:opacity-30";
  return (
    <span className="inline-flex shrink-0 items-center rounded-full border border-trait">
      <button type="button" aria-label={`Remove one: ${nom}`} disabled={valeur <= 0} onClick={() => onChange(valeur - 1)} className={touche}>
        −
      </button>
      <output className={cn("min-w-6 text-center text-[17px] font-semibold tabular-nums", valeur === 0 && "text-secondaire")}>
        {valeur}
      </output>
      <button
        type="button"
        aria-label={`Add one: ${nom}`}
        disabled={max !== undefined && valeur >= max}
        onClick={() => onChange(valeur + 1)}
        className={touche}
      >
        +
      </button>
    </span>
  );
}

/** Calls the engine and gives its own sentence back when it says no. */
export async function demander<T>(chemin: string, corps?: object, signal?: AbortSignal): Promise<T> {
  const reponse = await fetch(
    chemin,
    corps
      ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps), signal }
      : { signal },
  );
  const donnees = await reponse.json().catch(() => null);
  if (!reponse.ok) throw new Error(donnees?.error?.message ?? "The engine did not answer. Try again.");
  return donnees as T;
}

export const phrase = (cause: unknown) =>
  cause instanceof Error ? cause.message : "The engine did not answer. Try again.";
