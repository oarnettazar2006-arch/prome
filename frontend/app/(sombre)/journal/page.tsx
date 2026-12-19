import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { BadgeVerdict } from "@/components/prome/badges";
import { Chiffre } from "@/components/prome/Chiffre";
import { milliers } from "@/components/prome/depuis-api";
import { Attente, Erreur } from "@/components/prome/Etats";
import type {
  ApprentissageResponse,
  LeconJournal,
  PointCourbe,
  SourceLecon,
  StatutLecon,
} from "@/lib/api/types";
import { apprentissage } from "@/lib/engine/learning/journal";

export const metadata: Metadata = { title: "PROME · Journal de nuit" };

const ORIGINE: Record<SourceLecon, string> = {
  trouvee_seule: "Trouvée par PROME, seul",
  regle_connue: "Idée du métier, mise à l'épreuve",
  correction: "Tirée d'une correction humaine",
};

function nombre(valeur: number, decimales: number): string {
  return valeur.toLocaleString("fr-FR", {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  });
}

/** 0.5679 becomes "56,8 %" (or "57 %" without decimals). */
function pourcent(part: number, decimales = 1): string {
  return `${nombre(part * 100, decimales)}\u00a0%`;
}

/** "2025-T1" becomes "T1 2025". */
function trimestreFr(trimestre: string): string {
  const [annee, t] = trimestre.split("-");
  return t ? `${t} ${annee}` : trimestre;
}

function compter(lecons: LeconJournal[], statut: StatutLecon): number {
  return lecons.filter((l) => l.statut === statut).length;
}

function Courbe({ points }: { points: PointCourbe[] }) {
  return (
    <table className="w-full border-collapse text-left text-[15px] tabular-nums">
      <caption className="pb-3 text-left text-[15px] text-secondaire">
        Part des pannes dont la pièce posée était dans les 3 pièces probables. PROME apprend ses
        leçons sur la première année : elles comptent à partir de la deuxième.
      </caption>
      <thead>
        <tr className="text-secondaire">
          <th scope="col" className="py-2 pr-3 font-medium">
            Trimestre
          </th>
          <th scope="col" className="py-2 pr-3 text-right font-medium">
            Sans leçon
          </th>
          <th scope="col" className="py-2 pr-3 text-right font-medium">
            Avec
          </th>
          <th scope="col" className="py-2 text-right font-medium">
            Pannes
          </th>
        </tr>
      </thead>
      <tbody>
        {points.map((p) => (
          <tr key={p.trimestre} className="border-t border-trait">
            <th scope="row" className="py-2 pr-3 font-medium">
              {trimestreFr(p.trimestre)}
            </th>
            <td className="py-2 pr-3 text-right">{pourcent(p.top3, 0)}</td>
            <td className="py-2 pr-3 text-right font-semibold">
              {p.top3AvecLecons === null ? (
                <span className="font-normal text-secondaire">pas encore</span>
              ) : (
                pourcent(p.top3AvecLecons, 0)
              )}
            </td>
            <td className="py-2 text-right text-secondaire">{milliers(p.nbCas)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Regle({ lecon, calculeLe }: { lecon: LeconJournal; calculeLe: string }) {
  const source = `${lecon.nbCasTestes === null ? "" : `${milliers(lecon.nbCasTestes)} cas, `}calculé par l'app le ${calculeLe} (GET /api/apprentissage)`;
  return (
    <li className="border-t border-trait first:border-t-0">
      <details className="group">
        <summary className="flex min-h-14 cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-1 py-3 [&::-webkit-details-marker]:hidden">
          <BadgeVerdict verdict={lecon.statut} />
          <span className="texte flex-1 basis-64">{lecon.texte}</span>
        </summary>
        <div className="flex flex-col gap-2 pb-4 text-[15px]">
          {lecon.avant !== null && lecon.apres !== null ? (
            <p className="flex flex-wrap items-center gap-x-3">
              <span className="text-secondaire">Sans</span>
              <Chiffre valeur={pourcent(lecon.avant)} source={source} />
              <span className="text-secondaire">Avec</span>
              <Chiffre valeur={pourcent(lecon.apres)} source={source} />
            </p>
          ) : null}
          <p>{lecon.motif}</p>
          <p className="text-secondaire">Ce qui est comparé : {lecon.mesure}</p>
          {lecon.limite ? (
            <p className="text-secondaire">Ce que ça ne prouve pas : {lecon.limite}</p>
          ) : null}
          <p className="text-secondaire">{ORIGINE[lecon.source]}</p>
        </div>
      </details>
    </li>
  );
}

// The engine computes the exams at request time: nothing is written ahead.
async function Journal() {
  await connection();
  let reponse: ApprentissageResponse | null = null;
  try {
    reponse = apprentissage();
  } catch {
    reponse = null;
  }
  if (reponse === null) {
    return <Erreur detail="Le calcul des examens a échoué. Recharge la page pour le relancer." />;
  }

  const { calcul, courbe, lecons, recherche } = reponse;
  const calculeLe = new Date(calcul.faitLe).toLocaleString("fr-FR", {
    dateStyle: "short",
    timeStyle: "medium",
    timeZone: "Europe/Paris",
  });

  return (
    <div className="grid gap-8 lg:grid-cols-[2fr_3fr]">
      <section aria-labelledby="titre-recherche" className="flex flex-col gap-4">
        <h1 id="titre-recherche" className="text-[24px] font-bold">
          Ce que PROME a cherché seul
        </h1>
        <p className="texte">{recherche.phrase}</p>
        <p className="text-[14px] text-secondaire">
          Calculé le {calculeLe}, en {nombre(calcul.dureeMs / 1000, 1)} s, sur{" "}
          {milliers(calcul.visitesLues)} visites.
        </p>
        <details>
          <summary className="flex min-h-11 cursor-pointer items-center text-[15px] underline underline-offset-4">
            Voir les {recherche.nbEssais} essais
          </summary>
          <ul className="flex flex-col text-[15px]">
            {recherche.idees.map((i) => (
              <li
                key={`${i.tour}-${i.id}`}
                className="flex items-baseline justify-between gap-x-4 border-t border-trait py-2 first:border-t-0"
              >
                <span className={i.retenue ? "font-semibold" : "text-secondaire"}>
                  {i.texte}
                  {i.retenue ? " Retenue." : ""}
                </span>
                <span className="whitespace-nowrap tabular-nums">
                  {i.ecart > 0 ? "+" : ""}
                  {nombre(i.ecart * 100, 1)} pt
                </span>
              </li>
            ))}
          </ul>
          <p className="pt-2 text-[14px] text-secondaire">
            Écarts mesurés sur la première année. Seule l&apos;idée retenue passe l&apos;examen de
            la deuxième.
          </p>
        </details>

        <h2 className="mt-4 text-[20px] font-bold">Courbe d&apos;apprentissage</h2>
        <Courbe points={courbe} />
      </section>

      <section aria-labelledby="titre-regles" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 id="titre-regles" className="text-[24px] font-bold">
            Règles testées sur deux ans
          </h2>
          <p className="text-[14px] text-secondaire">
            Gardées : {compter(lecons, "gardee")}. Rejetées : {compter(lecons, "rejetee")}. Pas
            assez de cas : {compter(lecons, "pas_assez_de_cas")}.
          </p>
        </div>
        <ul className="flex flex-col">
          {lecons.map((l) => (
            <Regle key={l.id} lecon={l} calculeLe={calculeLe} />
          ))}
        </ul>
      </section>
    </div>
  );
}

// Night log, on the big screen. Everything in JetBrains Mono. Stage scale.
export default function JournalPage() {
  return (
    <div data-echelle="scene" className="flex flex-1 flex-col font-mono">
      <header className="verre-cannele">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-x-6 px-4 py-2 sm:px-8">
          <Link href="/" className="inline-flex min-h-11 items-center font-sans text-[18px] font-bold">
            PROME
          </Link>
          <p className="text-[15px]">Journal de nuit</p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-8">
        <Suspense
          fallback={
            <Attente
              titre="PROME refait ses examens"
              detail="Il relit deux ans de visites. Quelques secondes au premier passage."
            />
          }
        >
          <Journal />
        </Suspense>
      </main>
    </div>
  );
}
