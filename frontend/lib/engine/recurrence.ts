// Une seule définition de la « pièce répétée » : la même famille de pièce changée
// au moins deux fois sur 12 mois, le dernier changement datant de moins de 12 mois.
// Fonction pure : elle ne lit pas le dataset.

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
