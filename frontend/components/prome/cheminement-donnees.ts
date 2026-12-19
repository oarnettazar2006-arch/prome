// The line of reasoning of PROME, step by step: for a real call, and for the
// decision of the management. Every step is read from an answer of the engine:
// its own words, its own counts, its own measured times. Nothing is added: what
// the engine did not measure has no figure here.

import type { AppelsResponse, PropositionsResponse, TypeOption } from "@/lib/api/types";
import { PIECES_PROBABLES } from "@/lib/mocks/decisions";
import { decisionDirectionExemple } from "@/lib/mocks/decisions-direction";
import { en, enListe } from "./anglais";
import { jourFr, milliers } from "./depuis-api";
import type { PictoId } from "./Embleme";

export type TonPas = "lu" | "appris" | "alerte" | "choix";

export type Pas = {
  cle: string;
  /** "ecoute": found while the client speaks. "analyse": worked out right after. */
  moment: "ecoute" | "analyse";
  ton: TonPas;
  /** Pictogram of the step. The conclusion has none: it carries the emblem. */
  picto?: PictoId;
  titre: string;
  texte: string;
  /** Lines read and time measured, when the engine gave them. */
  meta?: string;
  /** What PROME compared at this step. The one it kept is marked. */
  details?: Array<{ titre?: string; texte: string; retenu?: boolean }>;
};

/** 87.52 becomes "88 ms", 0.39 becomes "0.4 ms". */
function ms(duree: number): string {
  const v = duree >= 10 ? Math.round(duree) : Math.round(duree * 10) / 10;
  return `${String(v)}\u00a0ms`;
}

function mesure(lignes: number | null, dureeMs: number | null): string | undefined {
  const morceaux = [
    lignes === null ? null : `${milliers(lignes)} line${lignes > 1 ? "s" : ""}`,
    dureeMs === null ? null : ms(dureeMs),
  ].filter(Boolean);
  return morceaux.length > 0 ? morceaux.join(" · ") : undefined;
}

export const LIBELLE_OPTION: Record<TypeOption, string> = {
  piece_a_bord: "Part on board",
  habitude: "Knows the machine",
  niveau: "Level",
  charge: "Day's workload",
};

function existe<T>(valeur: T | null | false | undefined): valeur is T {
  return valeur !== null && valeur !== undefined && valeur !== false;
}

// ---------- The call (POST /api/appels, then POST /api/propositions) ----------

const pluriel = (n: number, mot: string) => `${milliers(n)} ${mot}${n > 1 ? "s" : ""}`;

/** Pictogram of each source the engine reads during the call. */
const PICTO_SOURCE: Record<string, PictoId> = {
  Fiche: "onde",
  Clients: "lieu",
  Machines: "froid",
  Visites: "outil",
  Gravité: "alerte",
};

/** The steps of a real call, in order. During the call only the first ones exist: the rest follows the hang up. */
export function pasDeLAppel(appel: AppelsResponse | null, p: PropositionsResponse | null): Pas[] {
  if (!appel) return [];
  const entendu = appel.etapes.map(
    (e): Pas => ({
      cle: `appel-${e.source}`,
      moment: "ecoute",
      ton: "lu",
      picto: PICTO_SOURCE[e.source] ?? "journal",
      titre: en(e.source),
      texte: en(e.detail),
      meta: mesure(e.lignes, e.dureeMs),
    }),
  );
  if (!p) return entendu;

  /** What the engine measured on one source, when it read it. */
  const lu = (source: string) => {
    const e = p.etapes?.find((etape) => etape.source === source);
    return e ? mesure(e.lignes, e.dureeMs) : undefined;
  };
  const analyse: Array<Omit<Pas, "moment"> | null | false> = [
    p.casSemblables > 0 && {
      cle: "cas",
      ton: "lu",
      picto: "historique",
      titre: "Similar cases",
      texte: `${pluriel(p.casSemblables, "breakdown")} on this machine type and this brand.`,
      meta: lu("Pannes passées"),
    },
    ...p.leconsAppliquees
      .filter((l) => l.appliquee)
      .map((l): Omit<Pas, "moment"> => ({
        cle: `lecon-${l.id}`,
        ton: "appris",
        picto: "journal",
        titre: "Lesson applied",
        texte: en(l.texte),
        meta:
          l.id === PIECES_PROBABLES.lecon
            ? `${PIECES_PROBABLES.sans} → ${PIECES_PROBABLES.avec}`
            : undefined,
      })),
    p.pieces.length > 0 && {
      cle: "pieces",
      ton: "lu",
      picto: "piece",
      titre: "Likely parts",
      texte: `${pluriel(p.pieces.length, "part")} drawn from past cases.`,
      meta: lu("Stocks"),
      details: p.pieces.map((piece) => ({
        titre: en(piece.libelle),
        texte: `${milliers(piece.casSemblables)} case${piece.casSemblables > 1 ? "s" : ""}, ${milliers(piece.casAutresMarques)} on other brands. ${en(piece.disponibilite.texte)}.`,
      })),
    },
    p.recurrence && {
      cle: "recurrence",
      ton: "alerte",
      picto: "alerte",
      titre: "Repeated breakdown",
      texte: `${en(p.recurrence.motif)}.`,
      meta: lu("Visites"),
    },
    p.options.length > 0 && {
      cle: "options",
      ton: "lu",
      picto: "camion",
      titre: "Technician",
      texte:
        p.options.length > 1
          ? `${p.options.length} ways to choose, compared.`
          : "Only one person possible in this slot.",
      meta: lu("Planning"),
      details: p.options.map((o) => ({
        titre: `${LIBELLE_OPTION[o.type]}: ${o.techniciens.map((t) => t.prenom).join(", ")}`,
        texte: `${enListe(o.raisons).join(". ")}.`,
        retenu: o.conseille,
      })),
    },
    p.technicien
      ? {
          cle: "choix",
          ton: "choix",
          titre: "Suggestion",
          texte: `${p.technicien.prenom}. ${enListe(p.technicien.raisons).join(". ")}.`,
        }
      : p.raison !== null && {
          cle: "choix",
          ton: "alerte",
          titre: "No suggestion",
          texte: en(p.raison),
        },
  ];
  return [...entendu, ...analyse.filter(existe).map((pas): Pas => ({ ...pas, moment: "analyse" }))];
}

/** What the engine read and how long it took, both measured on its side. */
export function bilanDeLAppel(appel: AppelsResponse, p: PropositionsResponse | null): string {
  const etapes = [...appel.etapes, ...(p?.etapes ?? [])];
  const lignes = etapes.reduce((somme, e) => somme + (e.lignes ?? 0), 0);
  const duree = etapes.reduce((somme, e) => somme + (e.dureeMs ?? 0), 0);
  return `${pluriel(lignes, "line")} read in ${ms(duree)} by the engine.`;
}

// ---------- The decision of the management (GET /api/decisions/direction) ----------

const d = decisionDirectionExemple;
const pourcent = (taux: number) => `${Math.round(taux * 100)}%`;

export const PAS_DIRECTION: Pas[] = [
  {
    cle: "mesure",
    moment: "analyse",
    ton: "lu",
    picto: "camion",
    titre: "Measure",
    texte: `${milliers(d.mesures.demandePresente.servies)} parts on board out of ${milliers(d.mesures.demandePresente.demandes)} requested, or ${pourcent(d.mesures.demandePresente.taux)}.`,
    meta: `from ${jourFr(d.mesures.anneeMesure.debut)} to ${jourFr(d.mesures.anneeMesure.fin)}`,
  },
  {
    cle: "kits",
    moment: "analyse",
    ton: "lu",
    picto: "stock",
    titre: "Van kits",
    texte: `${milliers(d.mesures.kitPresent.servies)} kit parts on board out of ${milliers(d.mesures.kitPresent.demandes)}, or ${pourcent(d.mesures.kitPresent.taux)}.`,
  },
  {
    cle: "liste",
    moment: "analyse",
    ton: "lu",
    picto: "piece",
    titre: "Shopping list",
    texte: `${d.budget.nbPieces} references chosen over year\u00a01, or ${milliers(d.budget.nbCouples)} parts in ${d.budget.nbCamions} vans.`,
    meta: `€${milliers(d.budget.coutHt)} out of €${milliers(d.budget.plafondHt)}`,
  },
  {
    cle: "effets",
    moment: "analyse",
    ton: "lu",
    picto: "direction",
    titre: "Estimate",
    texte: "3 calculations, from the widest to the most cautious.",
    details: [
      {
        titre: `Ideal: ${milliers(d.effets.ideal.retours)} return visits`,
        texte: en(d.effets.ideal.phrase),
      },
      {
        titre: `With stock-outs: ${milliers(d.effets.avecRuptures.retours)} return visits`,
        texte: en(d.effets.avecRuptures.phrase),
      },
      {
        titre: `Cautious: ${milliers(d.effets.prudent.retours)} return visits`,
        texte: en(d.effets.prudent.phrase),
        retenu: true,
      },
    ],
  },
  {
    cle: "limites",
    moment: "analyse",
    ton: "alerte",
    picto: "alerte",
    titre: "Limits",
    texte: `${d.limites.length} limits stated with the estimate.`,
    details: d.limites.map((l) => ({ texte: en(l) })),
  },
  {
    cle: "choix",
    moment: "analyse",
    ton: "choix",
    titre: "Suggestion",
    texte: en(d.carte.recommandation),
  },
];

export const BILAN_DIRECTION = `Calculated by the engine on ${d.carte.contexte.length} files of the dataset.`;
