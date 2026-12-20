import { en } from "./anglais";
import { noter } from "./langue-memoire";

// English names of the parts and machines that `en()` does not know yet.
// The number and the brand stay as they are in the catalogue.

const NOMS: [string, string][] = [
  ["Compresseur hermétique", "Hermetic compressor"],
  ["Ventilateur évaporateur EC", "EC evaporator fan"],
  ["Ventilateur condenseur", "Condenser fan"],
  ["Sonde de température NTC", "NTC temperature probe"],
  ["Thermostat mécanique universel", "Universal mechanical thermostat"],
  ["Joint de porte magnétique", "Magnetic door gasket"],
  ["Résistance de dégivrage", "Defrost heater"],
  ["Détendeur thermostatique", "Thermostatic expansion valve"],
  ["Filtre déshydrateur", "Filter drier"],
  ["Recharge fluide frigorigène (kg)", "Refrigerant refill (kg)"],
  ["Contacteur / relais", "Contactor / relay"],
  ["Condensateur de démarrage", "Start capacitor"],
  ["Bras de lavage / rinçage", "Wash / rinse arm"],
  ["Surchauffeur / chaudière", "Booster / boiler"],
  ["Générateur de vapeur / résistance four", "Steam generator / oven heater"],
  ["Charnière / ferme-porte", "Hinge / door closer"],
  ["Moteur d'extraction", "Extraction motor"],
  ["Armoire réfrigérée", "Refrigerated cabinet"],
  ["Lave-vaisselle à capot", "Hood dishwasher"],
  ["Groupe de condensation", "Condensing unit"],
  ["Chambre froide positive", "Cold room"],
  ["Chambre froide négative", "Freezer room"],
  ["Four mixte", "Combi oven"],
  ["Hotte d'extraction", "Extraction hood"],
  ["Saladette / table réfrigérée", "Refrigerated counter"],
  ["Cellule de refroidissement", "Blast chiller"],
  ["Vitrine réfrigérée", "Refrigerated display case"],
  ["Fourneau / plaque", "Stove / hob"],
];

/** The name of a part or a machine in English, with a capital. The FR switch can show the French one again. */
export function nom(texte: string | null | undefined): string {
  if (!texte) return "";
  const connu = NOMS.find(([francais]) => texte.toLowerCase().startsWith(francais.toLowerCase()));
  const anglais = connu ? connu[1] + texte.slice(connu[0].length) : en(texte);
  return noter(anglais.charAt(0).toUpperCase() + anglais.slice(1), texte);
}

const minuscule = (texte: string) => texte.charAt(0).toLowerCase() + texte.slice(1);

/** The same name inside a sentence, without the capital. */
export function nomBas(texte: string | null | undefined): string {
  return texte ? noter(nom(texte).toLowerCase(), minuscule(texte)) : "";
}

/** What the technician reads once the report is approved. Both wordings are kept. */
export function bilanDeVisite(utilisees: { libelle: string; nombre: number }[], photos: number): string {
  const prises = photos ? `${photos} photo${photos > 1 ? "s" : ""}. ` : "";
  const anglais = utilisees.map((p) => `${p.nombre} ${nomBas(p.libelle)}`).join(", ");
  const francais = utilisees.map((p) => `${p.nombre} ${minuscule(p.libelle)}`).join(", ");
  return noter(
    `${anglais ? `Used: ${anglais}. ` : ""}${prises}Your van is up to date.`,
    `${francais ? `Utilisé : ${francais}. ` : ""}${prises}Ton camion est à jour.`,
  );
}

/** "1 visit", "3 visits". */
export const pluriel = (n: number, mot: string) => `${n} ${mot}${n === 1 ? "" : "s"}`;
