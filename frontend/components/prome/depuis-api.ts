// Turns an answer of the engine (docs/API.md) into the one card every space draws.
// Nothing is computed here: the figures stay the engine's. Its French sentences are shown in English.

import type { DecisionDirectionResponse } from "@/lib/api/types";
import { en } from "./anglais";
import type { Decision } from "./decision";

const MOIS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2025-12-01" becomes "1 Dec 2025". */
export function jourFr(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return iso;
  const mois = MOIS[Number(m[2]) - 1];
  return mois ? `${Number(m[3])} ${mois} ${m[1]}` : iso;
}

/** "9931" becomes "9,931". */
export function milliers(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

// Sentences of the direction card the shared translator does not know yet.
// Matched as written by the engine (served on 19.12.2026); unknown text goes on to en().
const DIRECTION: Record<string, string> = {
  Direction: "Management",
  "Visites de Paris": "Paris visits",
  "Stock des camions": "Van stock",
  "Prix des pièces": "Part prices",
  "Quand la pièce manque dans le camion, le technicien repart la commander et revient. Pour 3996 pièces demandées sur l'année, seules 25 % étaient à bord.":
    "When the part is missing from the van, the technician leaves to order it and comes back. Of 3,996 parts requested over the year, only 25% were on board.",
  "Pièces demandées vraiment à bord": "Requested parts actually on board",
  "1004 sur 3996": "1,004 out of 3,996",
  "Pièces prévues au kit vraiment à bord": "Kit parts actually on board",
  "1004 sur 1184": "1,004 out of 1,184",
  "Pièces à ajouter": "Parts to add",
  "484 dans 44 camions": "484 in 44 vans",
  "Remplacements dans l'année": "Replacements in the year",
  "environ 10 662 € d'achat": "about €10,662 of purchases",
  "Acheter environ 10 000 € de pièces pour les camions de Paris, et éviter environ 300 retours par an.":
    "Buy about €10,000 of parts for the Paris vans, and avoid about 300 return visits per year.",
  "Essai sur 10 camions pendant 4 semaines, comparés aux 34 autres : on compte les dépannages finis en « pièce à commander ».":
    "Trial on 10 vans for 4 weeks, compared with the other 34: we count call-outs closed as “part to order”.",
  "Liste choisie sur l'année 1, effet mesuré sur l'année 2.":
    "List chosen on year 1, effect measured on year 2.",
};

/** One sentence of the engine, in English: the card's own table first, then the shared one. */
function enCarte<T extends string | null | undefined>(texte: T): T | string {
  if (!texte) return texte;
  const cle = texte.replace(/[\u202f\u00a0]/g, " ");
  return DIRECTION[cle] ?? en(texte);
}

/** The decision of GET /api/decisions/direction. The figure shown is the cautious one (`effets.prudent`). */
export function decisionDirectionDepuisApi(r: DecisionDirectionResponse): Decision {
  const { carte, effets, mesures } = r;
  const documents = carte.contexte.map((c) => c.docId).join(", ");
  const annee = `from ${jourFr(mesures.anneeMesure.debut)} to ${jourFr(mesures.anneeMesure.fin)}`;
  return {
    id: "direction-camions",
    salle: enCarte(carte.salle),
    espace: carte.espace,
    horodatage: null,
    contexte: carte.contexte.map((c) => ({ ...c, label: enCarte(c.label) })),
    detection: enCarte(carte.detection),
    preuves: carte.preuves.map((p) => ({
      ...p,
      texte: enCarte(p.texte),
      valeur: enCarte(p.valeur),
      source: `${documents}, measured year ${annee}`,
    })),
    recommandation: enCarte(carte.recommandation),
    gain: `About ${milliers(effets.prudent.retours)}`,
    gain_detail: "return visits avoided per year.",
    gain_type: carte.gain_type,
    gain_source: [
      `Simulation on past data, year ${annee}`,
      `With no stock-out: ${milliers(effets.ideal.retours)}`,
      `With stock-outs: ${milliers(effets.avecRuptures.retours)}`,
      enCarte(carte.regle_source) ?? "",
    ]
      .filter(Boolean)
      .join(". "),
    suivi: enCarte(carte.suivi),
    statut: carte.statut,
    raison_du_refus: enCarte(carte.raison_du_refus),
    regle_source: enCarte(carte.regle_source),
    effet_mesure: enCarte(carte.effet_mesure),
    retient: `Decision taken on this screen: nothing is ordered yet. After the trial, the result is compared with the estimate, about ${milliers(effets.prudent.retours)} return visits avoided per year.`,
  };
}
