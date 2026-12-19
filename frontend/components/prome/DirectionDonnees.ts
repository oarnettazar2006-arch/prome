import { jourFr, milliers } from "@/components/prome/depuis-api";
import { decisionDirection } from "@/lib/mocks/decisions";
import { decisionDirectionExemple } from "@/lib/mocks/decisions-direction";

// Static mocks of the engine response for the decision. `Avancement` reads
// GET /api/apprentissage and `Pertes` reads GET /api/pertes, both live.

const { budget, effets, mesures } = decisionDirectionExemple;
const MOTEUR = "réponse du moteur (GET /api/decisions/direction)";
const ANNEE = `année du ${jourFr(mesures.anneeMesure.debut)} au ${jourFr(mesures.anneeMesure.fin)}`;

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
    valeur: `${Math.round(mesures.demandePresente.taux * 100)}\u00a0%`,
    nature: "Mesuré",
    texte: "des pièces demandées étaient à bord du camion.",
    detail: `${milliers(mesures.demandePresente.servies)} pièces à bord sur ${milliers(mesures.demandePresente.demandes)} demandées`,
    part: mesures.demandePresente.taux,
    source: `${milliers(mesures.demandePresente.servies)} sur ${milliers(mesures.demandePresente.demandes)}, ${ANNEE}, ${MOTEUR}`,
  },
  {
    valeur: milliers(budget.nbCouples),
    nature: "Calculé",
    texte: `pièces à ajouter dans ${budget.nbCamions} camions.`,
    detail: `${milliers(budget.coutHt)}\u00a0€ hors taxes, sur un plafond de ${milliers(budget.plafondHt)}\u00a0€`,
    part: budget.coutHt / budget.plafondHt,
    source: `${budget.nbPieces} références différentes, liste choisie sur l'année 1, plafond de ${milliers(budget.plafondHt)}\u00a0€, ${MOTEUR}`,
  },
  {
    valeur: decisionDirection.gain ?? "",
    nature: "Estimé",
    texte: decisionDirection.gain_detail ?? "",
    detail: `${milliers(effets.avecRuptures.retours)} avec les ruptures de stock, sur ${milliers(effets.ideal.retours)} dans l'idéal`,
    part: effets.avecRuptures.retours / effets.ideal.retours,
    source: decisionDirection.gain_source ?? MOTEUR,
  },
];

/** The estimate is already one of the three figures: the card does not repeat it. */
export const DECISION_DIRECTION = { ...decisionDirection, gain: undefined };

/** Props of `Coquille` for the direction screen. */
export const COQUILLE_DIRECTION = {
  ici: "/direction",
  titre: "Direction",
  pour: "Logistique et direction · une seule décision",
  simule:
    "Décision : réponse du moteur copiée le 19/12/2026, l'écran ne l'appelle pas encore en direct. Pertes et apprentissage : calculés en direct par le moteur.",
} as const;
