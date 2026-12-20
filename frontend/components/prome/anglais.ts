// The engine answers in French: it reads the files of a French company.
// The interface is in English. This file turns the engine's fixed sentences into English
// at the moment they are shown. A figure, a name or a reference is never changed.
// A sentence it does not know stays as the engine wrote it.
// What a customer says on the phone is never translated: it is shown as heard.
// Each pair is kept (`noter`), so that the FR/EN switch can show the French sentence again.

import { noter } from "./langue-memoire";

const MOIS: Record<string, string> = {
  janvier: "January",
  février: "February",
  mars: "March",
  avril: "April",
  mai: "May",
  juin: "June",
  juillet: "July",
  août: "August",
  septembre: "September",
  octobre: "October",
  novembre: "November",
  décembre: "December",
};

/** Whole labels, matched as they are. */
const EXACT: Record<string, string> = {
  Fiche: "Record",
  Clients: "Customers",
  Machines: "Machines",
  Visites: "Visits",
  Gravité: "Severity",
  Pièces: "Parts",
  Planning: "Schedule",
  Stock: "Stock",
  Contrats: "Contracts",
};

const s = (n: string) => (Number(n) > 1 ? "s" : "");

type Motif = [RegExp, (m: string, ...g: string[]) => string];

/** Sentences and pieces of sentences, applied in order. */
const MOTIFS: Motif[] = [
  // Parts and machines of the example data.
  [/Électrovanne d'arrivée d'eau/g, () => "Water inlet solenoid valve"],
  [/électrovanne d'arrivée d'eau/g, () => "water inlet solenoid valve"],
  [
    /Pompe de vidange changée (\d+) fois entre (.+?) et (.+?)(?=$|\.)/g,
    (_, n, a, b) => `Drain pump changed ${n} time${s(n)} between ${a} and ${b}`,
  ],
  [/Pompe de vidange/g, () => "Drain pump"],
  [/pompe de vidange/g, () => "drain pump"],
  [/Régulateur électronique \/ carte de commande/g, () => "Electronic controller / control board"],
  [/Machine à glaçons/g, () => "Ice machine"],
  [/machine à glaçons/g, () => "ice machine"],
  [/ne fait plus de glace/g, () => "no longer makes ice"],
  // Stock.
  [/En stock à ([^()]+?) \((\d+)\)/g, (_, site, n) => `In stock at ${site} (${n})`],
  [/En rupture/g, () => "Out of stock"],
  [/À commander/g, () => "To order"],
  // Why a technician fits.
  [/Même site que le client/g, () => "Same site as the customer"],
  [/, Présent ce jour/g, () => ", on duty that day"],
  [/Présent ce jour/g, () => "On duty that day"],
  [/, Libre sur le créneau/g, () => ", free in the slot"],
  [/Libre sur le créneau/g, () => "Free in the slot"],
  [/A en camion : /g, () => "Has in the van: "],
  [/Pièce probable à bord : /g, () => "Likely part on board: "],
  [
    /(\d+) dépannages? terminés? sur ce type de machine \((.+?)\) en (\d+) mois/g,
    (_, n, type, mois) =>
      `${n} call-out${s(n)} closed on this machine type (${type}) in ${mois} months`,
  ],
  [/Niveau senior/g, () => "Senior level"],
  [/Niveau confirmé/g, () => "Experienced level"],
  [/Niveau junior/g, () => "Junior level"],
  [/Aucune visite planifiée ce jour-là/g, () => "No visit planned that day"],
  [/A déjà fait une visite sur cette machine/g, () => "Has already visited this machine"],
  // Severity.
  [/Panne totale/g, () => "Total breakdown"],
  [/Panne partielle/g, () => "Partial breakdown"],
  [
    /(\d+) visites? en (\d+) mois sur cette machine/g,
    (_, n, mois) => `${n} visit${s(n)} in ${mois} months on this machine`,
  ],
  [/Date limite du client : ce soir/g, () => "Customer deadline: tonight"],
  [/Date limite du client : /g, () => "Customer deadline: "],
  // Steps of the reading.
  [/Règles, sans modèle/g, () => "Rules, no model"],
  [
    /(\d+) fiches? proches? sur ([\d\u202f\u00a0 ]+\d|\d+)/g,
    (_, n, total) => `${n} close record${s(n)} out of ${total.replace(/[\u202f\u00a0 ]/g, ",")}`,
  ],
  [
    /(\d+) machines? possibles? sur (\d+) chez ce client/g,
    (_, n, total) => `${n} possible machine${s(n)} out of ${total} at this customer`,
  ],
  [/(P\d), (\d+) raisons?/g, (_, p, n) => `${p}, ${n} reason${s(n)}`],
  // Lessons.
  [
    /Regarder aussi les pannes des autres marques\./g,
    () => "Also look at the breakdowns of other brands.",
  ],
  // What a route answers when it cannot do the work.
  [
    /Le Mac est éteint : les dossiers ne sont pas partagés\. Ouvre le lien de la machine\./g,
    () => "The Mac is off: job files are not shared. Open the machine's link.",
  ],
  [
    /Trop de demandes à la fois pour le Mac\. Réessaie dans une minute, ou ouvre le lien de la machine\./g,
    () => "Too many requests at once for the Mac. Try again in a minute, or open the machine's link.",
  ],
  [/Le calcul a échoué\. Réessaie\./g, () => "The calculation failed. Try again."],
  [/Cette clé n'est pas la bonne\./g, () => "This key is not the right one."],
  // Months before a year, then thousands: "5 381" becomes "5,381".
  [
    /\b(janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre) (\d{4})\b/g,
    (_, mois, annee) => `${MOIS[mois]} ${annee}`,
  ],
  [/(\d)[\u202f\u00a0](\d{3})(?!\d)/g, (_, a, b) => `${a},${b}`],
];

/** One sentence of the engine, in English. Unknown text comes back unchanged. */
export function en(texte: string | null | undefined): string {
  if (!texte) return "";
  const exact = EXACT[texte];
  if (exact) return noter(exact, texte);
  let t = texte;
  for (const [motif, vers] of MOTIFS) t = t.replace(motif, vers);
  // The engine writes "…, Présent ce jour, Libre sur le créneau": no capital inside a sentence.
  return noter(t, texte.replace(/, (Présent ce jour|Libre sur le créneau)/g, (m) => m.toLowerCase()));
}

/** "Ice machine Frigonord": the type of a machine, then its brand. */
export function enMachine({ type, marque }: { type: string | null; marque: string | null }): string {
  const nom = (...mots: (string | null)[]) => mots.filter(Boolean).join(" ");
  return noter(nom(en(type), marque), nom(type, marque));
}

/** A list of sentences of the engine, in English. */
export function enListe(textes: readonly string[]): string[] {
  return textes.map(en);
}
