import Link from "next/link";
import { Embleme } from "./Embleme";

/** Stays visible on every screen that reads example data (team rule). */
export function BandeauSimule({ detail }: { detail?: string }) {
  return (
    <p
      role="note"
      className="sticky top-0 z-30 flex min-h-9 shrink-0 flex-wrap items-baseline justify-center gap-x-3 border-b border-trait bg-surface px-4 py-1.5 text-center text-texte"
    >
      <strong className="etiquette font-medium">Données simulées</strong>
      <span className="text-[13px] text-secondaire">
        {detail ?? "Exemple tiré du jeu de données de Brévane. Le moteur n'est pas encore branché."}
      </span>
    </p>
  );
}

/** Role band in the material: where you are, and the way back home. */
export function BandeauRole({ titre, pour }: { titre: string; pour?: string }) {
  return (
    <header className="matiere matiere-voile shrink-0">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-x-6 px-4 py-2 sm:px-8">
        <Link
          href="/"
          aria-label="Accueil de PROME"
          className="inline-flex min-h-11 items-center gap-2.5 text-[19px] font-semibold tracking-tight"
        >
          <Embleme className="text-[24px]" />
          PROME
        </Link>
        <p className="etiquette">
          <span>{titre}</span>
          {pour ? <span className="opacity-80"> · {pour}</span> : null}
        </p>
      </div>
    </header>
  );
}
