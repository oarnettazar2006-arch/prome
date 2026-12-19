// The line of reasoning of PROME, step by step, for the two example decisions.
// Every step is read from an answer of the engine (lib/mocks): its own words,
// its own counts, its own measured times. Nothing is added: what the engine did
// not measure has no figure here.

import type { TypeOption } from "@/lib/api/types";
import { appelExemple } from "@/lib/mocks/appels";
import { PIECES_PROBABLES } from "@/lib/mocks/decisions";
import { decisionDirectionExemple } from "@/lib/mocks/decisions-direction";
import { propositionsExemple } from "@/lib/mocks/propositions";
import { jourFr, milliers } from "./depuis-api";
import type { PictoId } from "./Embleme";

export type TonPas = "lu" | "appris" | "alerte" | "choix";

export type Pas = {
  cle: string;
  /** "ecoute": found while the client speaks. "analyse": worked out right after. */
  moment: "ecoute" | "analyse";
  ton: TonPas;
  /** Pictogram of the step, from our own set. The conclusion shows the emblem instead. */
  picto?: PictoId;
  titre: string;
  texte: string;
  /** Lines read and time measured, when the engine gave them. */
  meta?: string;
  /** What PROME compared at this step. The one it kept is marked. */
  details?: Array<{ titre?: string; texte: string; retenu?: boolean }>;
};

/** 87.52 becomes "88 ms", 0.39 becomes "0,4 ms". */
function ms(duree: number): string {
  const v = duree >= 10 ? Math.round(duree) : Math.round(duree * 10) / 10;
  return `${String(v).replace(".", ",")}\u00a0ms`;
}

function mesure(lignes: number | null, dureeMs: number | null): string | undefined {
  const morceaux = [
    lignes === null ? null : `${milliers(lignes)} ligne${lignes > 1 ? "s" : ""}`,
    dureeMs === null ? null : ms(dureeMs),
  ].filter(Boolean);
  return morceaux.length > 0 ? morceaux.join(" · ") : undefined;
}

const LIBELLE_OPTION: Record<TypeOption, string> = {
  piece_a_bord: "Pièce à bord",
  habitude: "Habitude de la machine",
  niveau: "Niveau",
  charge: "Charge du jour",
};

function existe<T>(valeur: T | null | false | undefined): valeur is T {
  return valeur !== null && valeur !== undefined && valeur !== false;
}

// ---------- The call (POST /api/appels, then POST /api/propositions) ----------

const p = propositionsExemple;

/** Pictogram of each source the engine reads during the call. */
const PICTO_SOURCE: Record<string, PictoId> = {
  Fiche: "onde",
  Clients: "lieu",
  Machines: "froid",
  Visites: "outil",
  Gravité: "alerte",
};

export const PAS_APPEL: Pas[] = [
  ...appelExemple.etapes.map(
    (e): Pas => ({
      cle: `appel-${e.source}`,
      moment: "ecoute",
      ton: "lu",
      picto: PICTO_SOURCE[e.source] ?? "journal",
      titre: e.source,
      texte: e.detail,
      meta: mesure(e.lignes, e.dureeMs),
    }),
  ),
  {
    cle: "cas",
    moment: "analyse" as const,
    ton: "lu" as const,
    picto: "historique" as const,
    titre: "Cas semblables",
    texte: `${milliers(p.casSemblables)} cas passés sur ce type de machine et cette marque.`,
  },
  ...p.leconsAppliquees
    .filter((l) => l.appliquee)
    .map(
      (l): Pas => ({
        cle: `lecon-${l.id ?? l.texte}`,
        moment: "analyse",
        ton: "appris",
        picto: "journal",
        titre: "Leçon appliquée",
        texte: l.texte,
        meta:
          l.id === PIECES_PROBABLES.lecon
            ? `${PIECES_PROBABLES.sans} → ${PIECES_PROBABLES.avec}`
            : undefined,
      }),
    ),
  p.pieces.length > 0 && {
    cle: "pieces",
    moment: "analyse" as const,
    ton: "lu" as const,
    picto: "piece" as const,
    titre: "Pièces probables",
    texte: `${p.pieces.length} pièces tirées des cas passés.`,
    details: p.pieces.map((piece) => ({
      titre: piece.libelle,
      texte: `${piece.casSemblables} cas, ${piece.casAutresMarques} sur d'autres marques. ${piece.disponibilite.texte}.`,
    })),
  },
  p.recurrence && {
    cle: "recurrence",
    moment: "analyse" as const,
    ton: "alerte" as const,
    picto: "alerte" as const,
    titre: "Panne répétée",
    texte: `${p.recurrence.motif}.`,
  },
  p.options.length > 0 && {
    cle: "options",
    moment: "analyse" as const,
    ton: "lu" as const,
    picto: "camion" as const,
    titre: "Technicien",
    texte: `${p.options.length} façons de choisir, comparées.`,
    details: p.options.map((o) => ({
      titre: `${LIBELLE_OPTION[o.type]} : ${o.techniciens.map((t) => t.prenom).join(", ")}`,
      texte: `${o.raisons.join(". ")}.`,
      retenu: o.conseille,
    })),
  },
  p.technicien && {
    cle: "choix",
    moment: "analyse" as const,
    ton: "choix" as const,
    titre: "Proposition",
    texte: `${p.technicien.prenom}. ${p.technicien.raisons.join(". ")}.`,
  },
].filter(existe);

const mesurees = appelExemple.etapes.filter((e) => e.dureeMs !== null);
const lignesLues = appelExemple.etapes.reduce((somme, e) => somme + (e.lignes ?? 0), 0);
const dureeTotale = mesurees.reduce((somme, e) => somme + (e.dureeMs ?? 0), 0);

/** What the engine measured on the call itself. The example replays it slowly, to be read. */
export const BILAN_APPEL = `${milliers(lignesLues)} lignes lues en ${ms(dureeTotale)} par le moteur. Rejoué ici au ralenti.`;

// ---------- The decision of the management (GET /api/decisions/direction) ----------

const d = decisionDirectionExemple;
const pourcent = (taux: number) => `${Math.round(taux * 100)}\u00a0%`;

export const PAS_DIRECTION: Pas[] = [
  {
    cle: "mesure",
    moment: "analyse",
    ton: "lu",
    picto: "camion",
    titre: "Mesure",
    texte: `${milliers(d.mesures.demandePresente.servies)} pièces à bord sur ${milliers(d.mesures.demandePresente.demandes)} demandées, soit ${pourcent(d.mesures.demandePresente.taux)}.`,
    meta: `du ${jourFr(d.mesures.anneeMesure.debut)} au ${jourFr(d.mesures.anneeMesure.fin)}`,
  },
  {
    cle: "kits",
    moment: "analyse",
    ton: "lu",
    picto: "stock",
    titre: "Kits des camions",
    texte: `${milliers(d.mesures.kitPresent.servies)} pièces de kit à bord sur ${milliers(d.mesures.kitPresent.demandes)}, soit ${pourcent(d.mesures.kitPresent.taux)}.`,
  },
  {
    cle: "liste",
    moment: "analyse",
    ton: "lu",
    picto: "piece",
    titre: "Liste d'achat",
    texte: `${d.budget.nbPieces} références choisies sur l'année\u00a01, soit ${milliers(d.budget.nbCouples)} pièces dans ${d.budget.nbCamions} camions.`,
    meta: `${milliers(d.budget.coutHt)}\u00a0€ sur ${milliers(d.budget.plafondHt)}\u00a0€`,
  },
  {
    cle: "effets",
    moment: "analyse",
    ton: "lu",
    picto: "direction",
    titre: "Estimation",
    texte: "3 calculs, du plus large au plus prudent.",
    details: [
      { titre: `Idéal : ${milliers(d.effets.ideal.retours)} retours`, texte: d.effets.ideal.phrase },
      {
        titre: `Avec les ruptures : ${milliers(d.effets.avecRuptures.retours)} retours`,
        texte: d.effets.avecRuptures.phrase,
      },
      {
        titre: `Prudent : ${milliers(d.effets.prudent.retours)} retours`,
        texte: d.effets.prudent.phrase,
        retenu: true,
      },
    ],
  },
  {
    cle: "limites",
    moment: "analyse",
    ton: "alerte",
    picto: "alerte",
    titre: "Limites",
    texte: `${d.limites.length} limites dites avec l'estimation.`,
    details: d.limites.map((l) => ({ texte: l })),
  },
  {
    cle: "choix",
    moment: "analyse",
    ton: "choix",
    titre: "Proposition",
    texte: d.carte.recommandation,
  },
];

export const BILAN_DIRECTION = `Calculé par le moteur sur ${d.carte.contexte.length} fichiers du jeu de données.`;
