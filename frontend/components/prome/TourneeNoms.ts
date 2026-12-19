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

/** "1 visit", "3 visits". */
export const pluriel = (n: number, mot: string) => `${n} ${mot}${n === 1 ? "" : "s"}`;
