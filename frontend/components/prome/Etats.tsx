import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Embleme } from "./Embleme";

/** A state is a few lines behind a coloured tab. No box. */
function Cadre({
  children,
  className,
  role,
}: {
  children: ReactNode;
  className?: string;
  role?: "status" | "alert";
}) {
  return (
    <div
      role={role}
      className={cn(
        "flex flex-col items-start gap-2 border-l-[3px] border-trait py-1 pl-4 text-texte",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Nothing to show yet, and why. */
export function Vide({ titre, detail }: { titre: string; detail?: string }) {
  return (
    <Cadre>
      <p className="texte font-semibold">{titre}</p>
      {detail ? <p className="texte max-w-[56ch] text-secondaire">{detail}</p> : null}
    </Cadre>
  );
}

/** PROME is reading or listening: the only place the emblem turns. */
export function Attente({ titre = "PROME travaille", detail }: { titre?: string; detail?: string }) {
  return (
    <div role="status" className="flex items-center gap-4 text-texte">
      <Embleme mouvement="vivant" className="text-[44px]" />
      <div className="flex flex-col gap-0.5">
        <p className="etiquette text-vermilion-texte">{titre}</p>
        {detail ? <p className="texte text-secondaire">{detail}</p> : null}
      </div>
    </div>
  );
}

/** What went wrong, then how to fix it. */
export function Erreur({
  titre = "Ça n'a pas marché",
  detail,
  onReessayer,
}: {
  titre?: string;
  detail: string;
  onReessayer?: () => void;
}) {
  return (
    <Cadre role="alert" className="border-reject">
      <p className="texte font-semibold text-reject-texte">{titre}</p>
      <p className="texte max-w-[56ch]">{detail}</p>
      {onReessayer ? (
        <button
          type="button"
          onClick={onReessayer}
          className="inline-flex min-h-11 items-center rounded-xl border-[1.5px] border-texte px-4 text-[16px] font-semibold transition-transform duration-150 active:scale-[0.97]"
        >
          Réessayer
        </button>
      ) : null}
    </Cadre>
  );
}

/** PROME does not know: the field stays empty and PROME gives the question to ask. Never a guess. */
export function PromeNeSaitPas({ champ, question }: { champ: string; question: string }) {
  return (
    <Cadre role="status" className="border-edit">
      <p className="texte font-semibold">PROME ne sait pas</p>
      <p className="texte">
        <span className="text-secondaire">Case laissée vide : </span>
        <span className="font-mono">{champ}</span>
      </p>
      <p className="texte">
        <span className="text-secondaire">Question à poser : </span>« {question} »
      </p>
    </Cadre>
  );
}
