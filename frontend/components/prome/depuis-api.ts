// Turns an answer of the engine (docs/API.md) into the one card every space draws.
// Nothing is computed here: the wording and the figures stay the engine's.

import type { DecisionDirectionResponse } from "@/lib/api/types";
import type { Decision } from "./decision";

/** "2025-12-01" becomes "01/12/2025". */
export function jourFr(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

/** "9931" becomes "9 931", with a narrow no-break space. */
export function milliers(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f");
}

/** The decision of GET /api/decisions/direction. The figure shown is the cautious one (`effets.prudent`). */
export function decisionDirectionDepuisApi(r: DecisionDirectionResponse): Decision {
  const { carte, effets, mesures } = r;
  const documents = carte.contexte.map((c) => c.docId).join(", ");
  const annee = `du ${jourFr(mesures.anneeMesure.debut)} au ${jourFr(mesures.anneeMesure.fin)}`;
  return {
    id: "direction-camions",
    salle: carte.salle,
    espace: carte.espace,
    horodatage: null,
    contexte: carte.contexte,
    detection: carte.detection,
    preuves: carte.preuves.map((p) => ({
      ...p,
      source: `${documents}, année mesurée ${annee}`,
    })),
    recommandation: carte.recommandation,
    gain: `Environ ${milliers(effets.prudent.retours)}`,
    gain_detail: "retours évités par an.",
    gain_type: carte.gain_type,
    gain_source: [
      `Simulation sur le passé, année ${annee}`,
      `Sans aucune rupture : ${milliers(effets.ideal.retours)}`,
      `Avec les ruptures : ${milliers(effets.avecRuptures.retours)}`,
      carte.regle_source ?? "",
    ]
      .filter(Boolean)
      .join(". "),
    suivi: carte.suivi,
    statut: carte.statut,
    raison_du_refus: carte.raison_du_refus,
    regle_source: carte.regle_source,
    effet_mesure: carte.effet_mesure,
    retient: `Décision prise sur cet écran : rien n'est encore commandé. Après l'essai, le résultat se compare à l'estimation, environ ${milliers(effets.prudent.retours)} retours évités par an.`,
  };
}
