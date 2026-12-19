// Proposed severity: visible rules, each with its reason. No model decides here.
// Source of the three levels: data/documents/procedure_depannage_2019.md
//   P1: loss of cold with goods inside, kitchen stopped during service. Visit the same day.
//   P2: breakdown that gets in the way. Within 24 h.
//   P3: the rest.
// Past visits are no reference: the same breakdown got several priorities in 98 % of frequent cases.
// So this is a proposal with reasons, not a score, and a human decides.
import { getVisitsOfMachine, norm } from "../data/index.ts";
import type { Gravite, GraviteProposee } from "../api/types.ts";
import { troubleOnly } from "./speech.ts";
import { degreesSaid, NUMBER } from "./temperature.ts";

/** Day of the dataset export. Visits of that day or later are never read. */
export const EXPORT_DAY = "2026-12-01";

export interface SeverityInput {
  /** Everything the caller said. */
  text: string;
  symptom: string | null;
  /** Machine type, when it is known. */
  type: string | null;
  /** Machine types that were said, when the machine itself is not known. */
  typesSaid?: string[];
  /** From `recentVisits`, 0 when the machine is not known. */
  visitsIn12Months: number;
  underContract: boolean;
}

const FREEZER = "Chambre froide négative";
const COLD_STORAGE = new Set([
  "Armoire réfrigérée",
  "Cellule de refroidissement",
  FREEZER,
  "Chambre froide positive",
  "Groupe de condensation",
  "Saladette / table réfrigérée",
  "Vitrine réfrigérée",
]);
/** From these temperatures, the cold is lost. */
const FRIDGE_LIMIT = 6;
const FREEZER_LIMIT = -12;
/** From this many visits in twelve months, the breakdown keeps coming back. */
const MANY_VISITS = 3;
const MAX_REASONS = 4;

// ---------- what the words say (no accent, no punctuation, denials already removed) ----------

const DANGER =
  /\b(?:odeur (?:de )?(?:gaz|brule|crame|fumee)|sent (?:fort )?(?:le )?(?:gaz|brule|crame|roussi)|fuite de gaz|fumee|(?:four|hotte|machine|frigo|piano|plaque|moteur|prise|vitrine|vaisselle|ca|il|elle) fume|etincelles?|(?:pris|prend|prendre|en|au|y a le|y a du|c est le) feu|incendie|flammes?|explos\w*|court circuit|blesse\w*|s est brulee?|electrocut\w*|electris\w*|decharge electrique|(?:pris|prend|prends|prendre|recu|recoit) (?:une |un |du |le |de la )?(?:petite? |grosse? )?(?:decharge|chataigne|courant|coup de jus|jus))\b/;

const FOOD =
  "(?:marchandises?|denrees?|nourriture|aliments?|viandes?|poissons?|crevettes|volailles?|charcuterie|jambons?|fromages?|yaourts?|laitages?|beurre|cremes?|oeufs|desserts?|gateaux?|patisseries|eclairs|tartes|macarons|entremets|mousses|chocolats|sorbets?|surgeles?|legumes|fruits|plats|repas|sandwichs?|sushis|produits(?! d entretien| de nettoyage| menagers)|(?:notre|mon|tout le|le) stock)";
const SPOILT = "(?:perdre|perdue?s?|jeter|jete\\w*|poubelle|tourner|couler|pourri\\w*|moisi\\w*|gach\\w*|abime\\w*|fichue?s?|foutue?s?|partir)";
const FOOD_SAID = new RegExp(`\\b${FOOD}\\b`);
const FOOD_SPOILT = new RegExp(`\\b${FOOD}(?: \\w+){0,6} ${SPOILT}\\b|\\b${SPOILT}(?: \\w+){0,6} ${FOOD}\\b`);
const MELTING = /\b(?:tout|ca|elles?|ils?|glaces|sorbets?|surgeles?|cremes?)(?: \w+){0,5} (?:fondre|fond|fondent|fondue?s?|couler|decongel\w*|degel\w*|ramolli\w*|pourri\w*)\b/;
/** « les glaces sont molles »: food only. A door seal may be soft too. */
const SOFT = new RegExp(`\\b(?:glaces|${FOOD})(?: \\w+){0,4} (?:mou|mous|molles?)\\b`);
/** The food is safe, or there is none. */
const FOOD_SAFE = new RegExp(
  `\\b(?:pas|plus|aucune?|sans) (?:de |d )?${FOOD}\\b|\\b(?:chambre|vitrine|armoire|frigo|elle|il) (?:est|etait) vide\\b|\\b(?:deja|tout|toute|on a|j ai|avons)(?: \\w+){0,2} (?:deplacee?s?|transferee?s?|videe?s?|demenagee?s?|mis ailleurs)\\b|\\bne risquent? rien\\b|\\ben securite\\b|\\ba l abri\\b`,
);

const COLD_LOSS = new RegExp(
  `\\b(?:refroidi\\w* (?:plus|pas|mal)|plus (?:du tout |assez )?(?:de|en) froid|(?:plus|pas) (?:assez |tres |vraiment )?froide?(?! que)|fait (?:plus|pas) (?:assez )?froid|(?:monte\\w*|remonte\\w*|grimpe) en temperature|temperature(?: \\w+){0,3} (?:monte\\w*|remonte\\w*|augmente|grimpe|elevee|trop haute|anormale)|(?:re)?monte\\w* (?:a|jusqu a) (?:moins |plus )?${NUMBER}|alarme (?:de )?(?:haute )?temperature|affiche hi|decongel\\w*|degel\\w*|ramolli\\w*|tiede|(?:est|devient) (?:toute? )?chaude?|trop chaude?|au lieu de (?:moins |plus )?${NUMBER}|descend (?:plus|pas)|perdu? (?:le|du|en) froid)\\b`,
);
/** Words between a small thing and the verb: « la poignée de la porte du four a lâché ». */
const OF_MACHINE = "(?: (?:de la|de l|de ma|de mon|de notre|du|de|d) \\w+(?: (?:froide|positive|negative|refrigeree|mixte|vaisselle))?){0,2} ";
/** A cold machine that « remonte », without a number. Not its blind, nor someone who goes upstairs. */
const CLIMBS = new RegExp(
  `(?<!\\b(?:store|rideau|vitre|porte|plateau|eau|commande)${OF_MACHINE})(?<!\\b(?:je|on|tu|y) )\\b(?:re)?monte\\b(?! (?:mal|plus|pas|sur|dans|en haut|au|les|la|le|des|une?)\\b)`,
);
/** « a lâché », « nous a lâchés », « vient de nous lâcher ». A handle that gives up does not stop the machine. */
const GAVE_UP = new RegExp(
  `(?<!\\b(?:poignee|joint|charniere|vis|ampoule|lampe|bouton|roulette|etagere|store|rideau)${OF_MACHINE})\\b(?:a|vient de|en train de) (?:nous |me |completement |encore )?lach(?:e|es|ee|ees|er)\\b`,
);
const VERBS = "(?:marche|fonctionne|demarre|allume|tourne|chauffe|repond|seche|lave|rince|cuit|aspire|souffle|ventile|gele|produit)";
const STILL = "(?:toujours |meme |vraiment |du tout )?";
const STOPPED = new RegExp(
  `\\b(?:en panne|en rade|hors service|hs|h s|(?:est|sont|completement|c est) morte?s?|a rendu l ame|a grille|${VERBS} ${STILL}plus(?! (?:ou moins|que|fort|vite|lentement|longtemps|doucement|bien|rarement|souvent))|${VERBS} ${STILL}pas(?! (?:bien|tres|trop|assez|beaucoup|fort|mal|plus|comme|toujours|a fond))|plus rien|disjonct\\w*|fait sauter|(?:est|s est) (?:arretee?|eteinte?|coupee?)|(?:fait|produit|sort|donne) (?:plus|pas) (?:de )?(?:glaces?|glacons?|rien)|plus (?:de|un|aucun) (?:glaces?|glacons?)|ecran eteint)\\b`,
);
/** An oven that stays cold is broken. A cold room that stays cold is fine. */
const STAYS_COLD = /\breste (?:froide?|eteinte?)\b/;
const WATER =
  /\b(?:fuit|fuites?|flaques?|inond\w*|deborde\w*|goutte|coule|en train de couler|vidange (?:toujours )?(?:plus|pas)|eau (?:reste|par terre|partout|au lieu de))\b/;
const KITCHEN_STOPPED =
  /\b(?:en plein service|cuisine (?:est )?(?:a l arret|arretee|bloquee)|(?:peux|peut|pouvons|peuvent) (?:plus|pas|rien) (?:\w+ )?(?:travailler|servir|produire|ouvrir|cuisiner|bosser|faire)|(?:dois|doit|devons|obliges? de|va devoir) (?:tout )?fermer|on est bloques?|clients (?:qui )?attendent)\b/;
/** The kitchen does not work any more: urgent by itself, whatever the words for the machine. */
const STANDSTILL =
  /\b(?:(?:cuisine|plonge|service) (?:est )?(?:completement |totalement )?(?:a l arret|arretee?|bloquee?)|(?:on est|nous sommes|tout est) (?:completement |totalement |tous )?a l arret)\b/;
const MACHINE_STILL = /\b(?:est|sont|reste) a l arret\b/;
/** Except when nobody is waiting for a repair. */
const PLANNED_STOP = /\b(?:travaux|renovation|conges|vacances|fermeture annuelle|(?:on est|nous sommes) fermes?|devis)\b/;
const COMES_BACK =
  /\b(?:(?:collegue|technicien|depanneur|gars|quelqu un|vous) (?:\w+ ){0,3}(?:venus?|venue|passee?s?)|retomb\w*|encore (?:une fois )?en panne|(?:de|a) nouveau|(?:deuxieme|troisieme|quatrieme|cinquieme|2e|3e|4e) fois|toujours la meme panne)\b/;
const NOT_URGENT = /\b(?:pas (?:tres |vraiment |du tout )?(?:urgente?|presse\w*)|pas d urgence|rien d urgent|quand vous (?:pouvez|voulez))\b/;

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

/** A temperature too high for these machines. Without any machine said, food must be mentioned. */
function tooWarm(t: string, kinds: string[]): boolean {
  const degrees = degreesSaid(t);
  if (kinds.length === 0) return FOOD_SAID.test(t) && degrees.some((d) => d >= FRIDGE_LIMIT);
  if (!kinds.some((k) => COLD_STORAGE.has(k))) return false;
  // « La chambre froide », without more: below zero, it is the freezer.
  const isFreezer = (d: number) => kinds.includes(FREEZER) && (kinds.length === 1 || d < 0);
  return degrees.some((d) => (isFreezer(d) ? d > FREEZER_LIMIT : d >= FRIDGE_LIMIT));
}

/** Plain words, without what is denied. A mark stays between two sentences: « le four tourne, pas de souci » is not « tourne pas ». */
const readable = (words: string): string =>
  norm(
    troubleOnly(words)
      .replace(/(\d)[.,]\d+/g, "$1")
      .replace(/(^|\s)[-\u2212](?=\d)/g, " moins ")
      .replace(/[.,;:!?\n]+/g, " stop "),
  );

export function proposeSeverity(input: SeverityInput): GraviteProposee {
  const everything = norm(input.text);
  const t = readable(`${input.text} . ${input.symptom ?? ""}`);
  // The symptom is cut out of the call: « a lâché », without the handle that did. These rules need the subject.
  const said = readable(input.text);
  const planned = PLANNED_STOP.test(everything);
  const kinds = input.type ? [input.type] : (input.typesSaid ?? []);
  const cold = kinds.some((k) => COLD_STORAGE.has(k));
  const storesFood = cold || kinds.length === 0;

  // A cold room that « chauffe » is losing its cold. An oven that « chauffe » is fine.
  const coldLoss =
    (storesFood && COLD_LOSS.test(t)) || (cold && (/\bchauffe\b(?! (?:plus|pas))/.test(t) || CLIMBS.test(said))) || tooWarm(t, kinds);
  const stopped =
    STOPPED.test(t) || GAVE_UP.test(said) || (MACHINE_STILL.test(said) && !planned) || (!cold && STAYS_COLD.test(t));
  const water = WATER.test(t);
  const breakdown = stopped || coldLoss;
  const goods = storesFood && !FOOD_SAFE.test(everything) && (FOOD_SPOILT.test(t) || MELTING.test(t) || SOFT.test(t) || (breakdown && FOOD_SAID.test(t)));
  const standstill = STANDSTILL.test(said) && !planned;

  // Each rule that applies gives a level and its reason. The highest level wins.
  const rules: [Gravite, string][] = [];

  if (DANGER.test(t)) rules.push(["P1", "Danger signalé : gaz, feu, électricité ou blessé"]);
  if (goods) rules.push(["P1", coldLoss ? "Perte de froid avec marchandise" : "Marchandise en danger"]);
  if (kinds.length === 1 && kinds[0] === FREEZER && breakdown) rules.push(["P1", "Froid négatif en panne"]);
  if (standstill || (KITCHEN_STOPPED.test(t) && (breakdown || water))) rules.push(["P1", "Travail arrêté chez le client"]);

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
    const deadline = NOT_URGENT.test(everything) ? null : deadlineSaid(input.text);
    if (deadline) rules.push([raised, `Date limite du client : ${deadline}`]);
    // The three contracts promise a delay (data/documents/conditions_contrats_2026.md): never the last level.
    if (input.underContract) rules.push(["P2", "Client sous contrat, délai garanti"]);
  }

  if (rules.length === 0) rules.push(["P3", described ? "Gêne, sans arrêt de la machine" : "Aucune panne décrite"]);
  const niveau = rules.map(([level]) => level).sort()[0];
  return { niveau, raisons: rules.map(([, reason]) => reason).slice(0, MAX_REASONS) };
}
