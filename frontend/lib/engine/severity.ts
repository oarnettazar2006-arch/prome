// Proposed severity: visible rules, each with its reason. No model decides here.
// Source of the three levels: data/documents/procedure_depannage_2019.md
//   P1: loss of cold with goods inside, kitchen stopped during service. Visit the same day.
//   P2: breakdown that gets in the way. Within 24 h.
//   P3: the rest.
// Past visits are no reference: the same breakdown got several priorities in 98 % of frequent cases.
// So this is a proposal with reasons, not a score, and a human decides.
import { getVisitsOfMachine, norm } from "../data/index.ts";
import type { Gravite, GraviteProposee } from "../api/types.ts";

/** Day of the dataset export. Visits of that day or later are never read. */
export const EXPORT_DAY = "2026-12-01";

export interface SeverityInput {
  /** Everything the caller said. */
  text: string;
  symptom: string | null;
  /** Machine type, known or only heard. */
  type: string | null;
  /** From `recentVisits`, 0 when the machine is not known. */
  visitsIn12Months: number;
  underContract: boolean;
}

const COLD_STORAGE = new Set([
  "Armoire réfrigérée",
  "Cellule de refroidissement",
  "Chambre froide négative",
  "Chambre froide positive",
  "Groupe de condensation",
  "Saladette / table réfrigérée",
  "Vitrine réfrigérée",
]);
/** From this many visits in twelve months, the breakdown keeps coming back. */
const MANY_VISITS = 3;
const MAX_REASONS = 4;

// ---------- what the words say (text without accents nor punctuation) ----------

const DANGER =
  /\b(odeur de (gaz|brule)|sent le (gaz|brule)|fuite de gaz|fumee|etincelles?|(pris|prend) feu|flammes?|electrocute\w*|pris? le jus|decharge electrique)\b/;
const GOODS =
  /\b(marchandises?|denrees|nourriture|decongel\w*|degel\w*|(va|vont|commence\w* a|en train de) (tout )?(fondre|couler|pourrir|tourner|se perdre)|(tout|ca|elles?|ils?) fond(ent)?|(tout|va|vais|faut|devoir|doit|dois) jeter|perdre (tout|toute?s?|nos|mes|notre|mon|la|le|les)|(notre|mon|tout le) stock)\b/;
const FOOD = /\b(viandes?|poissons?|produits|creme|gateaux|lait|legumes|aliments|sorbets?|surgeles?)\b/;
const NO_GOODS = /\b((pas|plus|aucune?|sans) (de )?(marchandises?|denrees|nourriture)|(chambre|vitrine|armoire|elle|il) est vide)\b/;
const COLD_LOSS =
  /\b(refroidi\w* (plus|pas)|plus (du tout )?(de|en) froid|temperature (monte|est montee?|remonte|augmente)|(est )?(re)?montee? (a|jusqu a) (moins |plus )?\w+|alarme (de )?(haute )?temperature|affiche hi|decongel\w*|au lieu de (moins )?\d+|est a [1-9]\d(?! (minutes?|heures?|metres?|km))|ne descend plus|perdu? (le|du|en) froid|fait plus froid)\b/;
const STOPPED =
  /\b(en panne|en rade|hors service|hs|h s|morte?|a lache|(marche|fonctionne|demarre|allume|tourne|chauffe|repond|seche) plus|(marche|fonctionne|demarre|allume|chauffe) pas(?! (bien|tres|trop|assez))|plus rien|disjoncte\w*|fait sauter|reste (froide?|eteinte?)|(est|s est) (arretee?|eteinte?|coupee?)|(fait|produit|sort|donne) (plus|pas) (de )?(glaces?|glacons?|rien)|plus (de|un|aucun) (glaces?|glacons?)|ecran eteint)\b/;
const WATER = /\b(fuit|fuites?|flaques?|inond\w*|deborde\w*|(goutte|coule) (partout|par terre)|vidange (plus|pas)|eau (reste|par terre|partout|au lieu de))\b/;
const KITCHEN_STOPPED =
  /\b(en plein service|cuisine (est )?(a l arret|arretee|bloquee)|(peux|peut|pouvons|peuvent) (plus|pas|rien) (\w+ )?(travailler|servir|produire|ouvrir|cuisiner|bosser|faire)|(dois|doit|devons|obliges? de|va devoir) (tout )?fermer|on est bloques?|clients (qui )?attendent)\b/;
const COMES_BACK =
  /\b((collegue|technicien|depanneur|gars|quelqu un|vous) (\w+ ){0,3}(venus?|venue|passee?s?)|retomb\w*|encore (une fois )?en panne|(de|a) nouveau|(deuxieme|troisieme|quatrieme|cinquieme|2e|3e|4e) fois|toujours la meme panne)\b/;

const WHEN =
  "ce soir|ce midi|cet apres midi|aujourd hui|apres demain|demain matin|demain soir|demain|ce week end|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|noel|le reveillon|la fin de semaine";
const EVENT =
  /\b(commandes?|evenements?|mariages?|banquets?|receptions?|anniversaires?|buffets?|cocktails?|soirees?|seminaires?|fetes?|inauguration|baptemes?|reveillon|personnes|couverts|invites|(du|de|plein de) monde)\b/;
const ACCENTS: Record<string, string> = {
  "cet apres midi": "cet après-midi",
  "aujourd hui": "aujourd'hui",
  "apres demain": "après-demain",
  "ce week end": "ce week-end",
  noel: "Noël",
  "le reveillon": "le réveillon",
};

/** A deadline said by the caller: « une commande samedi », « avant demain ». Not « depuis samedi ». */
export function deadlineSaid(text: string): string | null {
  const t = norm(text)
    .replace(new RegExp(`\\b(depuis|des|hier|avant) (hier|${WHEN})( (matin|soir|midi))?(?= (dernier|passe|derniere)\\b)`, "g"), " ")
    .replace(new RegExp(`\\bdepuis (\\w+ )?(${WHEN})\\b`, "g"), " ")
    .replace(new RegExp(`\\b(${WHEN}) (dernier|passe|derniere)\\b`, "g"), " ");
  const before = new RegExp(`\\b(?:pour|avant|d ici|jusqu a) (${WHEN})\\b`).exec(t);
  const when = before?.[1] ?? (EVENT.test(t) ? new RegExp(`\\b(${WHEN})\\b`).exec(t)?.[1] : undefined);
  return when ? (ACCENTS[when] ?? when) : null;
}

/** Finished breakdown and return visits on a machine, in the twelve months before a day. */
export function recentVisits(machineId: string, date: string): number {
  const from = `${Number(date.slice(0, 4)) - 1}${date.slice(4)}`;
  return getVisitsOfMachine(machineId).filter(
    (v) =>
      (v.type === "depannage" || v.type === "revisite") &&
      v.statut === "terminee" &&
      v.date !== null &&
      v.date >= from &&
      v.date < date,
  ).length;
}

// ---------- rules ----------

export function proposeSeverity(input: SeverityInput): GraviteProposee {
  const t = norm(`${input.text} . ${input.symptom ?? ""}`);
  const storesFood = input.type === null || COLD_STORAGE.has(input.type);
  // A cold room that « chauffe » is losing its cold. An oven that « chauffe » is fine.
  const coldLoss = storesFood && (COLD_LOSS.test(t) || (input.type !== null && /\bchauffe\b(?! (plus|pas))/.test(t)));
  const stopped = STOPPED.test(t);
  const water = WATER.test(t);
  const breakdown = stopped || coldLoss;
  const goods = !NO_GOODS.test(t) && (GOODS.test(t) || (storesFood && breakdown && FOOD.test(t)));

  // Each rule that applies gives a level and its reason. The highest level wins.
  const rules: [Gravite, string][] = [];

  if (DANGER.test(t)) rules.push(["P1", "Danger signalé : gaz, feu ou électricité"]);
  if (goods) rules.push(["P1", coldLoss ? "Perte de froid avec marchandise" : "Marchandise en danger"]);
  if (input.type === "Chambre froide négative" && breakdown) rules.push(["P1", "Froid négatif en panne"]);
  if (KITCHEN_STOPPED.test(t) && (breakdown || water)) rules.push(["P1", "Travail arrêté chez le client"]);

  if (stopped) rules.push(["P2", "Panne totale"]);
  else if (coldLoss && !goods) rules.push(["P2", "Perte de froid"]);
  else if (water) rules.push(["P2", "Problème d'eau"]);

  // These facts raise a breakdown to P1, and a smaller trouble to P2.
  const raised: Gravite = breakdown ? "P1" : "P2";
  const described = breakdown || water || input.symptom !== null;
  if (described) {
    const visits = input.visitsIn12Months;
    if (visits >= MANY_VISITS) rules.push([raised, `${visits} visites en 12 mois sur cette machine`]);
    else if (COMES_BACK.test(t)) rules.push([raised, "Le client dit que la panne revient"]);
    const deadline = deadlineSaid(input.text);
    if (deadline) rules.push([raised, `Date limite du client : ${deadline}`]);
    // The three contracts promise a delay (data/documents/conditions_contrats_2026.md): never the last level.
    if (input.underContract) rules.push(["P2", "Client sous contrat, délai garanti"]);
  }

  if (rules.length === 0) rules.push(["P3", described ? "Gêne, sans arrêt de la machine" : "Aucune panne décrite"]);
  const niveau = rules.map(([level]) => level).sort()[0];
  return { niveau, raisons: rules.map(([, reason]) => reason).slice(0, MAX_REASONS) };
}
