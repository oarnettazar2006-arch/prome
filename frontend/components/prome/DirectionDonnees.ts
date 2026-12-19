import { enD } from "@/components/prome/anglais-direction";
import { jourFr, milliers } from "@/components/prome/depuis-api";
import { decisionDirection } from "@/lib/mocks/decisions";
import { decisionDirectionExemple } from "@/lib/mocks/decisions-direction";

// Static mocks of the engine response for the decision. `Avancement` reads
// GET /api/apprentissage and `Pertes` reads GET /api/pertes, both live.

const { budget, effets, mesures } = decisionDirectionExemple;
const MOTEUR = "engine response (GET /api/decisions/direction)";
const ANNEE = `year from ${jourFr(mesures.anneeMesure.debut)} to ${jourFr(mesures.anneeMesure.fin)}`;

export type ChiffreDirection = {
  valeur: string;
  nature: string;
  texte: string;
  detail: string;
  part: number;
  source: string;
};

/** The three figures of the decision. Each one says how it was obtained, and where it comes from. */
export const CHIFFRES_DIRECTION: ChiffreDirection[] = [
  {
    valeur: `${Math.round(mesures.demandePresente.taux * 100)}%`,
    nature: "Measured",
    texte: "of the parts asked for were on board the van.",
    detail: `${milliers(mesures.demandePresente.servies)} parts on board out of ${milliers(mesures.demandePresente.demandes)} asked for`,
    part: mesures.demandePresente.taux,
    source: `${milliers(mesures.demandePresente.servies)} out of ${milliers(mesures.demandePresente.demandes)}, ${ANNEE}, ${MOTEUR}`,
  },
  {
    valeur: milliers(budget.nbCouples),
    nature: "Calculated",
    texte: `parts to add across ${budget.nbCamions} vans.`,
    detail: `€${milliers(budget.coutHt)} excluding tax, under a cap of €${milliers(budget.plafondHt)}`,
    part: budget.coutHt / budget.plafondHt,
    source: `${budget.nbPieces} different part numbers, list chosen on year 1, cap of €${milliers(budget.plafondHt)}, ${MOTEUR}`,
  },
  {
    valeur: decisionDirection.gain ?? "",
    nature: "Estimated",
    texte: enD(decisionDirection.gain_detail),
    detail: `${milliers(effets.avecRuptures.retours)} with stock-outs, out of ${milliers(effets.ideal.retours)} at best`,
    part: effets.avecRuptures.retours / effets.ideal.retours,
    source: decisionDirection.gain_source ? enD(decisionDirection.gain_source) : MOTEUR,
  },
];

/** The estimate is already one of the three figures: the card does not repeat it. */
export const DECISION_DIRECTION = { ...decisionDirection, gain: undefined };

/** Props of `Coquille` for the direction screen. */
export const COQUILLE_DIRECTION = {
  ici: "/direction",
  titre: "Management",
  pour: "Logistics and management · one single decision",
  simule:
    "Decision: engine response copied on 19 Dec 2026, the screen does not call it live yet. Losses and learning: calculated live by the engine.",
} as const;
