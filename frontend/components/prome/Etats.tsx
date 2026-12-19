import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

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
        "flex flex-col items-start gap-2 rounded-xl border border-dashed border-trait p-5 text-texte",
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
      {detail ? <p className="texte text-secondaire">{detail}</p> : null}
    </Cadre>
  );
}

/** PROME is reading or listening: the only place the vermilion dot pulses. */
export function Attente({ titre = "PROME travaille", detail }: { titre?: string; detail?: string }) {
  return (
    <Cadre role="status">
      <p className="texte flex items-center gap-3 font-semibold">
        <span aria-hidden className="size-2.5 animate-pulse rounded-full bg-vermilion" />
        {titre}
      </p>
      {detail ? <p className="texte text-secondaire">{detail}</p> : null}
    </Cadre>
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
    <Cadre role="alert" className="border-solid border-reject-texte">
      <p className="texte font-semibold text-reject-texte">{titre}</p>
      <p className="texte">{detail}</p>
      {onReessayer ? (
        <button
          type="button"
          onClick={onReessayer}
          className="inline-flex min-h-11 items-center rounded-lg border border-texte px-4 text-[16px] font-semibold"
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
    <Cadre role="status" className="border-solid">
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
