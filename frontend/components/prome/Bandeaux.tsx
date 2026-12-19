import Link from "next/link";

/** Stays visible on every screen that reads example data (team rule). */
export function BandeauSimule({ detail }: { detail?: string }) {
  return (
    <p
      role="note"
      className="sticky top-0 z-30 flex min-h-9 shrink-0 flex-wrap items-center justify-center gap-x-2 border-b border-trait bg-surface px-4 py-1.5 text-center font-mono text-[13px] text-texte"
    >
      <strong className="font-semibold">Données simulées</strong>
      <span className="text-secondaire">
        {detail ?? "Exemple tiré du jeu de données de Brévane. Le moteur n'est pas encore branché."}
      </span>
    </p>
  );
}

/** Role banner in fluted glass: where you are, and the way back home. */
export function BandeauRole({ titre, pour }: { titre: string; pour?: string }) {
  return (
    <header className="verre-cannele shrink-0">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-x-6 px-4 py-2 sm:px-8">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center text-[18px] font-bold tracking-tight"
        >
          PROME
        </Link>
        <p className="text-[15px]">
          <span className="font-semibold">{titre}</span>
          {pour ? <span className="opacity-85"> · {pour}</span> : null}
        </p>
      </div>
    </header>
  );
}
