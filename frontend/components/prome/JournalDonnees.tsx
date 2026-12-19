// Loads the night log: the engine computes the exams at request time,
// under a Suspense boundary. Nothing is written ahead.
import { Suspense } from "react";
import type { ReactNode } from "react";
import { connection } from "next/server";
import { Attente, Erreur } from "@/components/prome/Etats";
import type { Calcul, LeconJournal, PointCourbe, RechercheSeule } from "@/lib/api/types";
import { apprentissage } from "@/lib/engine/learning/journal";
import { accord, compter, nombre, pourcent, trimestreFr } from "./JournalOutils";

/** Everything the night log needs, ready to cross into a client view. */
export type JournalPrepare = {
  calcul: Calcul;
  courbe: PointCourbe[];
  lecons: LeconJournal[];
  recherche: RechercheSeule;
  calculeLe: string;
  /** Source line of every figure computed by the engine. */
  moteur: string;
  secondes: string;
  gardees: number;
  verdicts: string[];
  retenues: number;
  resume: string;
};

async function Charge({ vue }: { vue: (j: JournalPrepare) => ReactNode }) {
  await connection();
  let reponse = null;
  try {
    reponse = apprentissage();
  } catch {
    reponse = null;
  }
  if (reponse === null) {
    return (
      <div className="px-5 py-10 md:px-8">
        <Erreur detail="The exams could not be calculated. Reload the page to run them again." />
      </div>
    );
  }

  const { calcul, courbe, lecons, recherche } = reponse;
  const calculeLe = new Date(calcul.faitLe).toLocaleString("en-GB", {
    dateStyle: "short",
    timeStyle: "medium",
    timeZone: "Europe/Paris",
  });
  const dernier = courbe[courbe.length - 1];
  const premier = courbe[0];

  return vue({
    calcul,
    courbe,
    lecons,
    recherche,
    calculeLe,
    moteur: `calculated by the app on ${calculeLe} (GET /api/apprentissage)`,
    secondes: nombre(calcul.dureeMs / 1000, 1),
    gardees: compter(lecons, "gardee"),
    verdicts: [
      accord(compter(lecons, "gardee"), "kept", "kept"),
      accord(compter(lecons, "rejetee"), "rejected", "rejected"),
      accord(compter(lecons, "pas_assez_de_cas"), "without enough cases", "without enough cases"),
      accord(compter(lecons, "regle_humaine"), "human rule", "human rules"),
    ].filter((v): v is string => v !== null),
    retenues: recherche.idees.filter((i) => i.retenue).length,
    resume:
      dernier && premier
        ? `Part fitted among the 3 probable ones, from ${trimestreFr(premier.trimestre)} to ${trimestreFr(dernier.trimestre)}. Last quarter: ${pourcent(dernier.top3)} without the lessons${dernier.top3AvecLecons === null ? "" : `, ${pourcent(dernier.top3AvecLecons)} with them`}.`
        : "",
  });
}

/** The loading state and the error state of the night log, around any view. */
export function JournalCharge({ vue }: { vue: (j: JournalPrepare) => ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="px-5 py-10 md:px-8">
          <Attente
            titre="PROME is running its exams again"
            detail="It rereads two years of visits. A few seconds the first time."
          />
        </div>
      }
    >
      <Charge vue={vue} />
    </Suspense>
  );
}
