// What a caller denies or only asks about is not a breakdown: « il n'y a pas de fumée », « le four est réparé »,
// « quel est le prix quand un four est en panne ? ». These words are blanked before any rule reads the call.

/** Same length as the text, lower case, no accent, apostrophes as spaces. A match gives the caller's words back. */
export function flat(text: string): string {
  return Array.from(text, (c) => {
    if (c === "'" || c === "’") return " ";
    return c.length === 1 ? (c.normalize("NFD")[0] ?? c).toLowerCase() : "  ";
  }).join("");
}

const TROUBLE =
  "(?:en )?panne|fuites?|flaques?|fumees?|odeurs?(?: de (?:gaz|brule|crame|fumee))?|gaz|etincelles?|flammes?|feu|incendie|danger|explosion|blesses?|brulures?|degats?|problemes?";
const SMALL = "(?:(?:du tout|vraiment|encore|d|de|la|le|l|une?|en) )*";
/** « pas d'odeur de gaz, de fumée ni de flamme ». */
const DENIED = new RegExp(`\\b(?:pas|plus|aucune?|sans|ni|jamais) ${SMALL}(?:${TROUBLE})\\b(?:(?:,| ni| et| ou) ${SMALL}(?:${TROUBLE})\\b)*`, "g");
const NOTHING = /\brien n est (?:en panne|casse|grave|urgent)\b/g;

/** The caller wants a price, an invoice or a date, not a repair. */
const ENQUIRY =
  /\b(?:prix|tarifs?|combien (?:ca )?(?:coute|facture\w*)|devis|factures?|savoir si|une question|renseignements?|connaitre|acheter|louer|entretien|au cas ou)\b/;
const SUPPOSED =
  /\b(?:si|quand|lorsqu\w*|au cas ou) (?:jamais )?(?:une? |le |la |l |les |des |mon |ma |notre |nos |ca )?(?:[a-z-]+ ){0,4}?(?:est|sont|tombe\w*|serait|marche|fonctionne|chauffe|refroidit)(?: plus| pas| en panne| hs)+/g;
const OFFERED = /\b(?:reparez|depannez|intervenez|occupez|reprenez|vendez) (?:[a-z-]+ ){0,5}en panne\b/g;

/** It works again. Not « il n'est pas réparé », nor « il ne remarche toujours pas ». */
const REPAIRED =
  /(?<!\b(?:pas|plus|jamais|non) )\b(?:(?:est|etait|a ete|sont) (?:deja |enfin |maintenant )?repare\w*|remarche\w*|refonctionne\w*|reparti\w*|tout va bien|(?:marche|fonctionne|tourne) (?:a nouveau|de nouveau|tres bien|parfaitement|normalement|bien))\b(?! (?:pas|plus|toujours pas|mal))/;
const PAST = /\b(?:etait|etaient|avait|avaient)\b/;

const blank = (words: string): string => words.replace(/[^.,;:!?\n]/g, " ");

/** `flat(text)`, without what is denied, supposed or already repaired. */
export function troubleOnly(text: string): string {
  let t = flat(text).replace(DENIED, blank).replace(NOTHING, blank).replace(OFFERED, blank);
  if (ENQUIRY.test(t)) t = t.replace(SUPPOSED, blank);
  if (REPAIRED.test(t))
    t = t
      .split(/(?<=[.,;:!?\n]| mais )/)
      .map((clause) => (REPAIRED.test(clause) || PAST.test(clause) ? blank(clause) : clause))
      .join("");
  return t;
}
