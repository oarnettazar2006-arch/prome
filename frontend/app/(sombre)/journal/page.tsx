import type { Metadata } from "next";
import Link from "next/link";
import { BandeauSimule } from "@/components/prome/Bandeaux";
import { BadgeVerdict, PastilleGain } from "@/components/prome/badges";
import { Vide } from "@/components/prome/Etats";
import { hypotheses } from "@/lib/mocks/journal";

export const metadata: Metadata = { title: "PROME · Journal de nuit" };

// Night log, on the big screen. Everything in JetBrains Mono. Stage scale.
export default function JournalPage() {
  const gardees = hypotheses.filter((h) => h.verdict === "gardee").length;
  const rejetees = hypotheses.length - gardees;
  return (
    <div data-echelle="scene" className="flex flex-1 flex-col font-mono">
      <BandeauSimule detail="Règles mesurées ou estimées sur le jeu de données. La boucle de nuit n'est pas encore lancée." />
      <header className="verre-cannele">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-x-6 px-4 py-2 sm:px-8">
          <Link href="/" className="inline-flex min-h-11 items-center font-sans text-[18px] font-bold">
            PROME
          </Link>
          <p className="text-[15px]">Journal de nuit</p>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-7xl flex-1 gap-8 px-4 py-8 sm:px-8 lg:grid-cols-[2fr_3fr]">
        <section aria-labelledby="titre-flux" className="flex flex-col gap-4">
          <h1 id="titre-flux" className="text-[24px] font-bold">
            En direct
          </h1>
          <Vide
            titre="La boucle n'a encore rien écrit"
            detail="Ses lignes apparaîtront ici, à leur heure réelle, dès qu'elle tournera. Aucune ligne n'est écrite à l'avance."
          />
          <h2 className="mt-4 text-[20px] font-bold">Courbe d&apos;apprentissage</h2>
          <Vide
            titre="En attente du moteur"
            detail="La part des visites où la pièce posée était dans les 3 premières propositions, trimestre par trimestre."
          />
        </section>

        <section aria-labelledby="titre-regles" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <h2 id="titre-regles" className="text-[24px] font-bold">
              Règles testées sur deux ans
            </h2>
            <p className="text-[14px] text-secondaire">
              {gardees} gardées, {rejetees} rejetées
            </p>
          </div>
          <ul className="flex flex-col">
            {hypotheses.map((h) => (
              <li key={h.id} className="border-t border-trait first:border-t-0">
                <details className="group">
                  <summary className="flex min-h-14 cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-1 py-3 [&::-webkit-details-marker]:hidden">
                    <BadgeVerdict verdict={h.verdict} />
                    <span className="texte flex-1 basis-64">{h.enonce}</span>
                  </summary>
                  <div className="flex flex-col gap-1 pb-4 text-[15px]">
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span>{h.mesure}</span>
                      <PastilleGain type={h.type} />
                    </p>
                    <p className="text-secondaire">{h.methode}</p>
                    <p className="text-secondaire">Source : {h.source}</p>
                    <p className="text-secondaire">
                      Liste des cas testés : en attente du moteur.
                    </p>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
