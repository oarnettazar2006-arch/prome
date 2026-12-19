// Une seule définition de la « pièce répétée » : la même famille de pièce changée
// au moins deux fois sur 12 mois, le dernier changement datant de moins de 12 mois.
// Fonction pure : elle ne lit pas le dataset.

import type { Visit } from "../data/types.ts";

// ---------- repérer une pièce changée (un seul endroit pour tout le moteur) ----------

/** Familles de pièces suivies (premier segment de la référence). Les recharges de fluide n'en font pas partie. */
export const FAMILLES_SUIVIES: ReadonlySet<string> = new Set([
  "COMP", "VEVAP", "VCOND", "REGUL", "SONDE", "THERM", "JOINT", "RESIS", "DETEN", "FILTR",
  "POMPE", "ELECV", "CONTA", "CONDO", "BRAS", "SURCH", "GENVA", "CHARN", "MOTEX",
]);

export const familleDe = (ref: string): string => ref.split("-")[0];

/**
 * Une visite « terminée » où personne n'a touché la machine : « Client absent au 2e passage, rien fait. »
 * 368 visites à Paris, 152 à Lyon. Ce n'est ni un échec du technicien, ni un dépannage.
 */
export const rienFait = (v: Visit): boolean => /client absent/i.test(v.compteRendu ?? "");

/**
 * Références changées lors d'une visite faite : celles saisies dans `pieces_utilisees`,
 * sinon celles citées dans un compte rendu « changé » / « remplacé » d'une visite résolue.
 * Une visite annulée ou sans le client ne compte pas.
 */
export function refsChangees(v: Visit): string[] {
  if (v.statut === "annulee" || v.statut === "client_absent") return [];
  let refs = v.pieces.map((p) => p.ref);
  if (refs.length === 0 && v.resultat === "resolu" && v.compteRendu && /chang|remplac/i.test(v.compteRendu))
    refs = v.piecesCitees;
  return refs.filter((r) => FAMILLES_SUIVIES.has(familleDe(r)));
}

/** Une famille par visite, même si deux références de la famille sont citées. */
export function famillesChangees(v: Visit): string[] {
  return [...new Set(refsChangees(v).map(familleDe))];
}

// ---------- dates dites à l'oral ----------

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

/** « le 26 novembre », « le 1er décembre », avec l'année si elle change de celle du jour de référence. */
export function dateParlee(iso: string, reference: string): string {
  const [a, m, j] = iso.split("-").map(Number);
  const jour = j === 1 ? "1er" : String(j);
  const annee = String(a) === reference.slice(0, 4) ? "" : ` ${a}`;
  return `le ${jour} ${MOIS[m - 1]}${annee}`;
}

// ---------- la répétition ----------

/** Fenêtre de la répétition, en jours. */
export const FENETRE_JOURS = 365;
/** Sous ce délai entre le premier et le dernier changement, on dit « en moins de six mois ». */
export const SIX_MOIS_JOURS = 183;

export interface Changement {
  famille: string;
  /** "AAAA-MM-JJ" */
  date: string;
}

export interface Repetition {
  famille: string;
  /** Nombre de changements dans la fenêtre de 12 mois qui finit au dernier. */
  fois: number;
  premiere: string;
  derniere: string;
  /** Vrai seulement si premier et dernier changement sont à moins de 183 jours. */
  moinsDeSixMois: boolean;
}

const jourUtc = (iso: string): number => Date.parse(iso + "T00:00:00Z") / 86400000;

/**
 * La famille répétée la plus marquée avant `date` : le plus de changements, puis le plus récent.
 * Un dernier changement vieux de plus de 12 mois avant `date` ne compte pas.
 */
export function pieceRepetee(changements: Changement[], date: string): Repetition | null {
  const parFamille = new Map<string, string[]>();
  for (const c of changements) {
    if (c.date >= date) continue;
    parFamille.set(c.famille, [...(parFamille.get(c.famille) ?? []), c.date]);
  }
  let meilleur: Repetition | null = null;
  for (const [famille, brut] of parFamille) {
    const dates = [...brut].sort();
    const derniere = dates[dates.length - 1];
    if (jourUtc(date) - jourUtc(derniere) > FENETRE_JOURS) continue;
    const dansFenetre = dates.filter((d) => jourUtc(derniere) - jourUtc(d) <= FENETRE_JOURS);
    if (dansFenetre.length < 2) continue;
    const premiere = dansFenetre[0];
    const candidat: Repetition = {
      famille,
      fois: dansFenetre.length,
      premiere,
      derniere,
      moinsDeSixMois: jourUtc(derniere) - jourUtc(premiere) < SIX_MOIS_JOURS,
    };
    if (!meilleur || candidat.fois > meilleur.fois || (candidat.fois === meilleur.fois && derniere > meilleur.derniere))
      meilleur = candidat;
  }
  return meilleur;
}
