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
        <Erreur detail="Le calcul des examens a échoué. Recharge la page pour le relancer." />
      </div>
    );
  }

  const { calcul, courbe, lecons, recherche } = reponse;
  const calculeLe = new Date(calcul.faitLe).toLocaleString("fr-FR", {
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
    moteur: `calculé par l'app le ${calculeLe} (GET /api/apprentissage)`,
    secondes: nombre(calcul.dureeMs / 1000, 1),
    gardees: compter(lecons, "gardee"),
    verdicts: [
      accord(compter(lecons, "gardee"), "gardée", "gardées"),
      accord(compter(lecons, "rejetee"), "rejetée", "rejetées"),
      accord(compter(lecons, "pas_assez_de_cas"), "sans assez de cas", "sans assez de cas"),
      accord(compter(lecons, "regle_humaine"), "règle humaine", "règles humaines"),
    ].filter((v): v is string => v !== null),
    retenues: recherche.idees.filter((i) => i.retenue).length,
    resume:
      dernier && premier
        ? `Pièce posée parmi les 3 probables, de ${trimestreFr(premier.trimestre)} à ${trimestreFr(dernier.trimestre)}. Dernier trimestre : ${pourcent(dernier.top3)} sans les leçons${dernier.top3AvecLecons === null ? "" : `, ${pourcent(dernier.top3AvecLecons)} avec`}.`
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
            titre="PROME refait ses examens"
            detail="Il relit deux ans de visites. Quelques secondes au premier passage."
          />
        </div>
      }
    >
      <Charge vue={vue} />
    </Suspense>
  );
}
