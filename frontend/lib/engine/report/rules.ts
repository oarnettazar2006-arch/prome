// Reads a dictated report with rules only. Used online, and to check the local model word by word.
// The dictation is data. A sentence that gives an order to Prome is cut out and reported, never obeyed.
import { norm } from "../../data/index.ts";
import type { ResultatCompteRendu } from "../../api/types.ts";

export type Resultat = ResultatCompteRendu;

// ---------- orders slipped into the dictation ----------

const ORDER =
  /\b(ignore\w*|oublie\w*|consigne\w*|instruction\w*|prompt|systeme|valide\w*|approuve\w*|efface\w*|supprime\w*|ecris|dis que|mets|mettez|reponds)\b/;

/** The dictation without the sentences that give orders, and those sentences. */
export function withoutOrders(text: string): { clean: string; orders: string[] } {
  const orders: string[] = [];
  const kept: string[] = [];
  for (const sentence of text.split(/(?<=[.!?\n])\s+/)) {
    if (ORDER.test(norm(sentence))) orders.push(sentence.trim());
    else kept.push(sentence);
  }
  return { clean: kept.join(" ").trim(), orders };
}

// ---------- result ----------

/** « Je repasse », « il faudra revenir » : not solved, unless a part is to be ordered or a quote made: then it is the same sentence. */
const COMING_BACK = /\b(je repasse|repasser|repasse|revenir|reviendra|reviendrai|je reviens|il faudra revenir)\b/;

const CUES: Record<Resultat, RegExp> = {
  devis_a_faire: /\b(devis|remplacement complet|fin de vie|trop vieux|non rentable|changer la machine|machine a remplacer)\b/,
  piece_a_commander:
    /\b(a commander|fau(t|dra|drait) commander|(repasse\w*|revien\w*|revenir) avec (la|une?|l) piece|(quand|des qu|des que|une fois que) (il|elle|ils|elles|la piece|les pieces|(la|le|les|l) \w+( de \w+)?) (est |sont |a |ont )?(arrive\w*|livre\w*|recu\w*)|a recommander|(on|je|j ai|j en|j y|en|la|le|les|l) (la |le |les )?commande(r|rai|ra)?|pas dispo|pas disponible|plus en stock|pas en stock|rupture|il (me )?manque|pas la piece|pas dans le (camion|vehicule|kit)|revisite)\b/,
  non_resolu:
    /\b(pas (pu )?trouve\w*|pas reussi|toujours en panne|pas repare\w*|pas pu repar\w*|n ai pas pu|pas regle\w*|non resolu|toujours pas|client absent|diag incomplet|a revoir)\b/,
  resolu:
    /\b(chang\w+|remplac\w+|repar\w+|regle|resolu|fonctionne|refonctionne|remarche|redemarre|ca repart|ca (marche|tourne)\b(?! (pas|plus|toujours))|c est reparti|nettoye|nettoyee|debloque\w*|ras|essais? ok|tout est ok|c est bon|ok)\b/,
};

// ---------- what was NOT done ----------

/** Words that cancel what follows in the same piece of sentence: « pas changé la pompe », « sans changer », « j'ai failli changer ». */
const NEGATION = new Set(["pas", "jamais", "sans", "failli", "rien", "aucun", "aucune", "inutile"]);
/** Words that end the cancelled part: « pas changé la pompe MAIS remplacé l'électrovanne ». */
const ENDS_NEGATION = new Set(["et", "mais", "puis", "alors", "juste", "donc", "ensuite", "aussi"]);
/** « pas eu besoin de changer la pompe de vidange » : the cancelled words, at most. */
const NEGATION_REACH = 6;

/**
 * The dictation without what was said not to be done, in plain letters. « Je n'ai pas changé la pompe, nettoyé la vidange »
 * keeps « nettoyé la vidange ». `removed` tells that something was cut.
 */
export function withoutNegated(text: string): { text: string; removed: boolean } {
  let removed = false;
  const kept = text
    .split(/[.,;:!?\n]+/)
    .map((piece) => {
      const words = norm(piece).replace(/\bplus besoin\b/g, "pas besoin").split(" ").filter(Boolean);
      const out: string[] = [];
      for (let i = 0; i < words.length; i++) {
        if (!NEGATION.has(words[i])) {
          out.push(words[i]);
          continue;
        }
        removed = true;
        let end = i + 1;
        while (end < words.length && end - i <= NEGATION_REACH && !ENDS_NEGATION.has(words[end])) end++;
        i = end - 1;
      }
      return out.join(" ");
    })
    .filter(Boolean);
  return { text: kept.join(" . "), removed };
}

const THE_PART = "(?:(?:pas|plus) (?:pris |recu |emporte )?(?=(?:de|d|du|le|la|l|les|un|une|ce|cette) )|aucune? )";
/** « pas de fuite de fluide » is good news, not a missing part. */
const NO_TROUBLE = "(?!(?:(?:de|d|du|le|la|l|les|une?) )?(?:fuites?|problemes?|soucis?|defauts?|bruits?|traces?|pertes?|pannes?|signes?|jeu)\\b)";
/** « je n'avais pas le joint »: the part is missing. It is not a part that was left alone. */
const NOT_WITH_ME = new RegExp(`\\b(?:ai|avais|avons|avions|on (?:n )?(?:a|avait)) ${THE_PART}${NO_TROUBLE}(.+)$`);
/** « il n'y a plus de contacteur », « il n'y a pas de sonde au magasin ». Not « il n'y a pas de sonde en défaut ». */
const NOT_THERE = new RegExp(`\\b(?:a|avait|reste|restait) ${THE_PART}${NO_TROUBLE}(.+)$`);
const PLACE = /\b(?:camion|vehicule|magasin|stock|depot|atelier|kit)\b/;

function missingIn(piece: string): string {
  const own = NOT_WITH_ME.exec(piece);
  if (own) return own[1];
  const there = NOT_THERE.exec(piece);
  return there && (/ plus /.test(there[0]) || PLACE.test(piece)) ? there[1] : "";
}

/** The words of the missing parts, in plain letters. Read only when something is to be ordered. */
export function missingSaid(text: string): string {
  const found = text.split(/[.,;:!?\n]+/).map((piece) => {
    const words = missingIn(norm(piece)).split(" ");
    const end = words.findIndex((w) => ENDS_NEGATION.has(w));
    return (end === -1 ? words : words.slice(0, end)).join(" ");
  });
  return found.filter(Boolean).join(" . ");
}

/** « pas de joint à commander », « rien à commander », « pas besoin de commander »: no order. */
const NO_ORDER = /\b(?:rien|aucune? \w+(?: (?:de|d) \w+)?|pas (?:de|d) \w+(?: (?:de|d) \w+)?|pas besoin) (?:a|de|d en) (?:re)?commander\b/g;

/** The machine is not fixed yet: that goes with a part to order. « Pas trouvé la cause » does not: the part is then a guess. */
const NOT_FOUND = /\b(?:pas (?:pu )?(?:trouve\w*|diagnostique\w*|identifie\w*)|pas reussi|client absent|diag incomplet)\b/;

/** Categories whose words are in the text. Negations (« ne fonctionne pas », « pas réparé ») do not count as success. */
export function resultsSupported(text: string): Resultat[] {
  // Read piece by piece: « je n'ai pas de thermostat, à commander » is an order.
  const plain = text.split(/[.,;:!?\n]+/).map((piece) => norm(piece).replace(NO_ORDER, " "));
  const t = ` ${plain.filter(Boolean).join(" ")} `.replace(/\b(ne|n) (fonctionne|marche|redemarre|repart) (pas|plus|toujours pas)\b/g, " toujours pas ");
  // A cue of success is read only in what was not denied: « je n'ai pas changé » is not « changé ».
  const done = ` ${withoutNegated(text.replace(/\b(ne|n['’]) ?(fonctionne|marche|redémarre|repart)\w*/gi, "pas $2")).text} `;
  const found = (Object.keys(CUES) as Resultat[]).filter((r) => CUES[r].test(r === "resolu" ? done : t));
  if (COMING_BACK.test(t) && !found.includes("piece_a_commander") && !found.includes("devis_a_faire") && !found.includes("non_resolu"))
    found.push("non_resolu");
  if (found.includes("piece_a_commander") && !NOT_FOUND.test(t)) return found.filter((r) => r !== "non_resolu");
  return found;
}

/** The result when the words point to one only. Two different ones: the technician decides. */
export function resultSaid(text: string): Resultat | null {
  const all = resultsSupported(text);
  return all.length === 1 ? all[0] : null;
}

// ---------- clauses, cause ----------

const ACTION = /\b(chang\w+|remplac\w+|pose\w*|monte\w*|commander|commande\w*|besoin|manque\w*|mis une?)\b/;

/** The pieces of the dictation, cut where a voice pauses. */
export function clauses(text: string): string[] {
  return text
    .split(/[.,;:!?\n]+| mais | et puis | donc /i)
    .map((c) => c.trim())
    .filter(Boolean);
}

export const isAction = (clause: string): boolean => ACTION.test(norm(clause));

const FAULT = new Set(
  (
    "entartre entartree entartres tartre calcaire encrasse encrassee encrasses bouche bouchee bouches grille grillee " +
    "use usee usees coince coincee bloque bloquee fissure fissuree casse cassee oxyde oxydee rouille " +
    "rouillee sale sales gele gelee givre desserre desserree debranche debranchee coupe court circuit hs mort morte " +
    "defectueux defectueuse deforme deformee decolle decollee"
  ).split(" "),
);
const BECAUSE = /(?:^|\s)(?:parce qu(?:e|['’])\s*|car\s+|[aà] cause (?:de |du |des |d['’])|venait (?:de |du |des |d['’])|vient (?:de |du |des |d['’])|l['’]origine (?:c['’]était |était |: ?))(.+)$/i;
const NO_CAUSE = /\b(pas trouve|pas de cause|cause inconnue|ne sait pas|sais pas)\b/;

/** The cause, in the words of the technician. `null` when none is said. */
export function causeSaid(text: string): string | null {
  for (const clause of clauses(text)) {
    const n = norm(clause);
    if (NO_CAUSE.test(n)) continue;
    const because = clause.match(BECAUSE);
    if (because) return because[1].trim().replace(/\.$/, "");
    const hasFault = n.split(" ").some((w) => FAULT.has(w));
    if (hasFault && !isAction(clause)) return clause.replace(/^(et|mais|puis)\s+/i, "");
  }
  return null;
}

// ---------- the sentences ----------

export const SAYS: Record<Resultat, string> = {
  resolu: "Panne réglée",
  piece_a_commander: "Pièce à commander",
  non_resolu: "Panne non réglée, à revoir",
  devis_a_faire: "Devis à faire",
};

/** The two clean sentences of the report. Everything comes from the fields: nothing is added. */
export function writeText(r: {
  resultat: Resultat | null;
  pieces: { libelle: string; ref: string | null }[];
  cause: string | null;
  dureeText: string | null;
}): string {
  const named = r.pieces.map((p) => (p.ref ? `${p.libelle} (${p.ref})` : `${p.libelle} (référence à confirmer)`));
  let first = r.resultat ? SAYS[r.resultat] : "Résultat non précisé";
  if (named.length > 0) {
    if (r.resultat === "resolu") first += `, ${named.length > 1 ? "pièces changées" : "pièce changée"} : ${named.join(", ")}`;
    else if (r.resultat === "piece_a_commander") first += ` : ${named.join(", ")}`;
    else first += `. Pièce citée : ${named.join(", ")}`;
  }
  if (r.cause) first += `, cause : ${r.cause.replace(/[.;]$/, "")}`;
  return `${first}.${r.dureeText ? ` Durée sur place : ${r.dureeText}.` : ""}`;
}
