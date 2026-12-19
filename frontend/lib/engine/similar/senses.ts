// What a client means, from everyday words: « elle pleure » and « flaque devant la vitrine » are both a leak.
// Plain rules, for the days without the Mac. Read on the caller's words and on the words of past clients alike.
// A sentence may have several meanings, or none: then only its words are compared.
import { norm } from "../../data/index.ts";

export type Sense =
  | "fuite"
  | "givre"
  | "perte de froid"
  | "porte"
  | "bruit"
  | "alarme"
  | "arrêt"
  | "ne chauffe plus"
  | "lave mal"
  | "vidange"
  | "petits glaçons"
  | "plus de glaçons"
  | "eau au lieu de glaçons";

const ICE = "Machine à glaçons";
const HOT = new Set(["Four mixte", "Fourneau / plaque", "Lave-vaisselle à capot"]);

type Kind = "ice" | "hot" | "other";
const kindOf = (type: string): Kind => (type === ICE ? "ice" : HOT.has(type) ? "hot" : "other");

/** Each rule reads a text without accents nor punctuation. `only`: the machines where these words mean this. */
const RULES: { sense: Sense; only?: Kind[]; words: RegExp }[] = [
  {
    sense: "fuite",
    words:
      /\b(fuit|fuites?|fuir|flaques?|mares? |goutt\w*|coule(nt)?|degoulin\w*|pleur\w*|inond\w*|debord\w*|tremp\w*|mouill\w*|suint\w*|ruissel\w*|pataug\w*|serpill\w*|eponge\w*|piscine|seaux?|bassine|perd (de )?l eau|pisse|eau (par terre|partout|sous|devant|sur le (sol|carrelage))|(sol|carrelage|par terre) (est )?(tout )?(mouille|trempe|glissant))\b/,
  },
  {
    sense: "givre",
    only: ["other"],
    words:
      /\b(givr\w*|degivr\w*|bloc de glace|glace (sur|partout|au fond|dans|derriere)|(plein|pleine|couche|paquet|montagne|tas|mur) de glace|pris\w* (dans|en|par) (la |le )?(glace|gel)|neig\w*|banquise|iceberg|igloo|pole nord|stalactites?|congeres?|croute (blanche|de glace)|gele (partout|de partout)|glacons (sur|dans|partout))\b/,
  },
  {
    sense: "perte de froid",
    only: ["other"],
    words:
      /\b((plus|pas|moins) (assez |tres |vraiment |bien )?(de |en |au )?(froid|frais|froide|fraiche)|(fait|font|refroidi\w*) (plus|pas|mal)( assez)?( de)?( froid)?$|refroidi\w* (plus|pas|mal)|tiedes?|chaud\w*|chauffe\w*|temperature (monte|grimpe|remonte|augmente|ne)|(thermometre|affichage) (monte|grimpe|remonte|affiche)|haute temperature|affiche hi|est a \d+|au lieu de (moins )?\d+|descend (plus|pas)|\d+ degres|decongel\w*|degel\w*|(?<!au )fond(u|ue|us|ues|ent|re)?|ramolli\w*|en train de tourner|(a|ont|va|vont) tourner?|pourri\w*|(va|vais|faut|dois) (tout )?jeter|marchandise va partir)\b/,
  },
  {
    sense: "porte",
    words:
      /\b(portes?|joints?|poignees?|charnieres?|battants?|gonds?|caoutchoucs?|loquets?|entrouvert\w*|entrebaill\w*|baille|ferme (mal|plus|pas)|se (re)?ferme|(re)?fermer|reste ouverte?|s ouvre (toute )?seule?)\b/,
  },
  {
    sense: "bruit",
    words:
      /\b(bruits?|bruyant\w*|grinc\w*|vibr\w*|claqu\w*|siffl\w*|ronfl\w*|ronronn\w*|hurl\w*|bourdonn\w*|cogn\w*|tap(e|ent|ements?)|trembl\w*|ferraille|couin\w*|grond\w*|racl\w*|crisse\w*|cri(e|ent|er)|vacarme|boucan|tintamarre|raffut|tracteur|avion|helicoptere|marteau|perceuse|tambour|secou\w*|oreilles?|s entend (plus|pas)|assourdi\w*)\b/,
  },
  { sense: "alarme", words: /\b(alarmes?|sonn\w*|bip\w*|clignot\w*)\b/ },
  {
    sense: "arrêt",
    words:
      /\b((demarr\w*|allum\w*|marche|fonctionne|repond|reagit|tourne|part|lance|bouge) (plus|pas)|(veut|peut) (plus|pas) (demarrer|s allumer|partir|se lancer)|en (panne|rade|carafe)|mort\w*|h ?s|hors service|eteinte?s?|ecran (noir|eteint)|plus rien|disjonct\w*|plombs?|courant|(saute|sauter) (le|la|les|tout)|coupe\w* (toute? seule?|tout)|aucun (voyant|signe)|voyants?|(a|est) (lache|lachee|claquee?|grillee?|cuite?|foutue?)|rend\w* l ame|arretee?s?|s arrete)\b/,
  },
  {
    sense: "ne chauffe plus",
    only: ["hot"],
    words:
      /\b(chauff\w* (plus|pas|mal|rien|a peine)|(reste|restent|est|sont|sort|sortent) (tout |toute |encore )?(froid|tiede)\w*|eau (est )?(froide|tiede)|froide?s?|tiedes?|(pas|plus|jamais) (assez |tres |vraiment |bien )?(chaud|cuit)\w*|temperature|crue?s?|cuire|cuit (plus|pas|mal)|(monte|montent) (plus|pas))\b/,
  },
  {
    sense: "lave mal",
    words:
      /\b(lave(nt)? (mal|plus|pas)|mal lave\w*|sales?|crades?|gras\w*|traces?|taches?|propres?|depots?|voile|collee?s?|restes? (de|du) (nourriture|sauce|repas|manger)|relaver|degueu\w*)\b/,
  },
  {
    sense: "vidange",
    words:
      /\b(vidang\w*|(se )?vid(e|er|ent) (plus|pas|mal|jamais)|(plus|pas|jamais) (a )?(se )?vid(e|er)|evacu\w*|stagn\w*|croupi\w*|ecoul\w*|bouch\w*|egouts?|eau (reste|au fond|dedans|dans (le fond|la cuve))|au fond|(reste|est) (toute? )?pleine?( d eau)?|(part|va|descend) (plus|pas)( l eau)?$|s en va (plus|pas))\b/,
  },
  {
    sense: "petits glaçons",
    only: ["ice"],
    words:
      /\b(petite?s?|creux|creuse?s?|minuscules?|mini|riquiqui|fins?|fines?|minces?|taille|moitie|nains?|coquilles?|trous?|trouee?s?|vides? (a l interieur|dedans)|billes?|miettes?|rikiki|ridicules?)\b/,
  },
  {
    sense: "plus de glaçons",
    only: ["ice"],
    words:
      /\b((fait|produit|sort|donne|fabrique|tombe) (plus|pas|rien)|(plus|pas|zero|aucun) (de |un |un seul |d )?(glacons?|glaces?)|bac (est |reste )?(desesperement )?vide|plus rien)\b/,
  },
  {
    sense: "eau au lieu de glaçons",
    only: ["ice"],
    words: /\b(eau au lieu|que de l eau|de l eau a la place|fond(u|us|ent)|soupe)\b/,
  },
];

/** The meanings found in a text about a machine of this type. */
export function sensesOf(text: string, type: string): Set<Sense> {
  const flat = norm(text);
  const kind = kindOf(type);
  return new Set(RULES.filter((r) => (!r.only || r.only.includes(kind)) && r.words.test(flat)).map((r) => r.sense));
}
