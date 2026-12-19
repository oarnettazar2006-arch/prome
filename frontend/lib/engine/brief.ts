// Brief du technicien : ce qu'il écoute avant d'entrer chez le client.
// Aucun modèle d'IA : le texte est construit à partir des faits du dataset, donc il ne peut
// rien inventer, et il marche aussi quand le Mac de l'équipe est éteint.
// Ce fichier ne lit pas le dataset lui-même : la route lui passe une `BriefSource`.
import type { Machine, Visit } from "../data/types";
import type {
  ApiError,
  BriefADemander,
  BriefFaits,
  BriefResponse,
  BriefVisite,
  PieceChangee,
  TantQueTuEsLa,
} from "../api/types";
import { pieceRepetee } from "./recurrence.ts";

/** Jour de l'export du dataset : date par défaut du brief. */
export const DATE_EXPORT = "2026-12-01";
/** Limite du texte lu à voix haute, en mots (apostrophes comptées comme des coupures). */
export const MOTS_MAX = 60;

export interface BriefSource {
  getMachine(id: string): Machine | null;
  /** Les plus anciennes d'abord. */
  getVisitsOfMachine(id: string): Visit[];
  /** Les machines d'un client. */
  getMachinesOfClient(clientId: string): Machine[];
  /** Prénom seulement, ou null si le matricule est inconnu. */
  prenomTechnicien(matricule: string): string | null;
  /** Un contrat de maintenance actif existe pour ce client. */
  clientSousContrat(clientId: string): boolean;
}

export type ResultatBrief =
  | { status: 200; body: BriefResponse }
  | { status: 400 | 404; body: ApiError };

// ---------- mots de tous les jours ----------

const MOIS = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];

const NOMBRES = [
  "zéro",
  "un",
  "deux",
  "trois",
  "quatre",
  "cinq",
  "six",
  "sept",
  "huit",
  "neuf",
  "dix",
  "onze",
  "douze",
  "treize",
  "quatorze",
  "quinze",
  "seize",
  "dix-sept",
  "dix-huit",
  "dix-neuf",
  "vingt",
];

const enLettres = (n: number): string => (n >= 0 && n < NOMBRES.length ? NOMBRES[n] : String(n));
const majuscule = (s: string): string => (s === "" ? s : s[0].toUpperCase() + s.slice(1));

/** Nombre de mots, comme le texte est dit : « l'électrovanne » compte pour deux. */
export function compterMots(texte: string): number {
  return texte.split(/[\s'’]+/).filter((m) => m !== "").length;
}

const jourUtc = (iso: string): number => Date.parse(iso + "T00:00:00Z") / 86400000;

/** « le 26 novembre », « le 1er décembre », avec l'année si elle change de celle du brief. */
function dateParlee(iso: string, reference: string): string {
  const [a, m, j] = iso.split("-").map(Number);
  const jour = j === 1 ? "1er" : String(j);
  const annee = String(a) === reference.slice(0, 4) ? "" : ` ${a}`;
  return `le ${jour} ${MOIS[m - 1]}${annee}`;
}

// ---------- noms courants des pièces (jamais la référence) ----------

interface NomPiece {
  /** Avec l'article : « la pompe de vidange ». */
  def: string;
  feminin: boolean;
}

const PIECES: Record<string, NomPiece> = {
  COMP: { def: "le compresseur", feminin: false },
  VEVAP: { def: "le ventilateur de l'évaporateur", feminin: false },
  VCOND: { def: "le ventilateur du condenseur", feminin: false },
  REGUL: { def: "la carte de commande", feminin: true },
  SONDE: { def: "la sonde de température", feminin: true },
  THERM: { def: "le thermostat", feminin: false },
  JOINT: { def: "le joint de porte", feminin: false },
  RESIS: { def: "la résistance de dégivrage", feminin: true },
  DETEN: { def: "le détendeur", feminin: false },
  FILTR: { def: "le filtre déshydrateur", feminin: false },
  POMPE: { def: "la pompe de vidange", feminin: true },
  ELECV: { def: "l'électrovanne d'arrivée d'eau", feminin: true },
  CONTA: { def: "le contacteur", feminin: false },
  CONDO: { def: "le condensateur de démarrage", feminin: false },
  BRAS: { def: "le bras de lavage", feminin: false },
  SURCH: { def: "le surchauffeur", feminin: false },
  GENVA: { def: "le générateur de vapeur", feminin: false },
  CHARN: { def: "la charnière", feminin: true },
  MOTEX: { def: "le moteur d'extraction", feminin: false },
};

const familleDe = (ref: string): string => ref.split("-")[0];

// ---------- faits ----------

interface Changement {
  famille: string;
  date: string;
  matricule: string | null;
}

function visitesDuBrief(source: BriefSource, machineId: string, date: string): Visit[] {
  return source
    .getVisitsOfMachine(machineId)
    .filter((v) => v.date !== null && v.date < date && v.statut !== "annulee" && v.statut !== "client_absent")
    .sort((a, b) => (a.date as string).localeCompare(b.date as string) || a.id.localeCompare(b.id));
}

/** Pièces changées lors d'une visite : celles saisies, sinon celles citées dans un compte rendu « changé ». */
function changementsDe(v: Visit): string[] {
  let refs = v.pieces.map((p) => p.ref);
  if (refs.length === 0 && v.resultat === "resolu" && v.compteRendu && /chang|remplac/i.test(v.compteRendu))
    refs = v.piecesCitees;
  const familles = refs.map(familleDe).filter((f) => f in PIECES);
  return [...new Set(familles)];
}

// « Tant que tu es là » : la machine du même client qui a eu le plus de pannes.
const ARTICLE_MACHINE: Record<string, string> = {
  "Chambre froide positive": "la chambre froide positive",
  "Chambre froide négative": "la chambre froide négative",
  "Cellule de refroidissement": "la cellule de refroidissement",
  "Vitrine réfrigérée": "la vitrine réfrigérée",
  "Machine à glaçons": "la machine à glaçons",
  "Armoire réfrigérée": "l'armoire réfrigérée",
  "Lave-vaisselle à capot": "le lave-vaisselle à capot",
  "Saladette / table réfrigérée": "la saladette",
  "Groupe de condensation": "le groupe de condensation",
  "Four mixte": "le four mixte",
  "Hotte d'extraction": "la hotte d'extraction",
  "Fourneau / plaque": "le fourneau",
};

const CELLE_DE: Record<string, string> = {
  comptoir: "celle du comptoir",
  cave: "celle de la cave",
  laboratoire: "celle du laboratoire",
  cour: "celle de la cour",
  salle: "celle de la salle",
  "arrière-boutique": "celle de l'arrière-boutique",
  réserve: "celle de la réserve",
  "toit (groupe)": "celle du toit",
  cuisine: "celle de la cuisine",
  "sous-sol": "celle du sous-sol",
};

function tantQueTuEsLa(source: BriefSource, machine: Machine, date: string): TantQueTuEsLa | null {
  const debut = jourUtc(date) - 365;
  const autres = source.getMachinesOfClient(machine.clientId).filter((m) => m.id !== machine.id);
  let meilleure: { m: Machine; n: number } | null = null;
  for (const m of autres) {
    const n = source
      .getVisitsOfMachine(m.id)
      .filter(
        (v) =>
          v.type === "depannage" &&
          v.statut === "terminee" &&
          v.date !== null &&
          v.date < date &&
          jourUtc(v.date) >= debut,
      ).length;
    if (n < 2) continue;
    // Égalité : la plus ancienne (mise en service), puis l'identifiant.
    const plusAncienne =
      meilleure !== null &&
      n === meilleure.n &&
      ((m.miseEnService ?? "9999") < (meilleure.m.miseEnService ?? "9999") ||
        ((m.miseEnService ?? "9999") === (meilleure.m.miseEnService ?? "9999") && m.id < meilleure.m.id));
    if (!meilleure || n > meilleure.n || plusAncienne) meilleure = { m, n };
  }
  if (!meilleure) return null;
  const { m, n } = meilleure;
  let nom = m.type ? (ARTICLE_MACHINE[m.type] ?? "une autre machine") : "une autre machine";
  const memeType =
    m.type !== null && source.getMachinesOfClient(machine.clientId).some((x) => x.id !== m.id && x.type === m.type);
  if (memeType && m.localisation && CELLE_DE[m.localisation]) nom += `, ${CELLE_DE[m.localisation]}`;
  return {
    machineId: m.id,
    type: m.type,
    nbPannes: n,
    phrase: `Tant que tu es là, jette un œil à ${nom} : ${enLettres(n)} pannes en un an.`,
  };
}

/** Dernière demande de dépannage ou de revisite : vaut non réglée si elle l'est restée. */
function panneNonReglee(visites: Visit[]): string | null {
  const utiles = visites.filter(
    (v) => (v.type === "depannage" || v.type === "revisite") && v.resultat !== null,
  );
  const derniere = utiles[utiles.length - 1];
  if (!derniere) return null;
  return derniere.resultat === "non_resolu" || derniere.resultat === "piece_a_commander"
    ? (derniere.date as string)
    : null;
}

// ---------- demande ----------

function demande(machine: Machine, repetee: { famille: string; fois: number } | null): BriefADemander | null {
  if (machine.fluide && machine.chargeKg === null)
    return {
      champ: "charge_kg",
      phrase: "Prends la plaque en photo : la charge de gaz n'est pas notée.",
      raison: "La charge de gaz dit si un contrôle d'étanchéité est obligatoire.",
    };
  if (machine.miseEnService === null)
    return {
      champ: "mise_en_service",
      phrase: "Demande au client depuis quand la machine est installée.",
      raison: "Sans cette date, on ne connaît pas l'âge de la machine.",
    };
  if (repetee) {
    const piece = PIECES[repetee.famille].def;
    return {
      champ: "cause_panne",
      phrase: `Prends en photo ${piece} en place, avec ce qui l'entoure.`,
      raison: `Cette pièce a déjà été changée ${enLettres(repetee.fois)} fois : une photo aide à trouver la cause.`,
    };
  }
  return null;
}

/** Brief d'une machine que personne ne retrouve : on le dit simplement et on demande de quoi la retrouver. */
export function briefMachineInconnue(site?: string | null): { texteALire: string; aDemander: BriefADemander } {
  const lyon = site === "Vénissieux";
  return {
    texteALire: lyon
      ? "Je ne connais pas cette machine. À Lyon, beaucoup de bons n'ont pas de numéro. Relève le numéro de série sur la plaque."
      : "Je ne connais pas cette machine. Relève le numéro de série sur la plaque.",
    aDemander: {
      champ: "machine_id",
      phrase: "Relève le numéro de série sur la plaque.",
      raison: "Sans numéro, on ne retrouve pas l'historique de la machine.",
    },
  };
}

// ---------- texte lu à voix haute ----------

interface Phrase {
  texte: string;
  /** Plus petit = plus important, gardé en premier quand le texte est trop long. */
  priorite: number;
  /** Place dans le texte lu. */
  ordre: number;
}

function assembler(phrases: Phrase[], demandeTexte: string | null): string {
  let mots = demandeTexte ? compterMots(demandeTexte) : 0;
  const gardees: Phrase[] = [];
  for (const p of [...phrases].sort((a, b) => a.priorite - b.priorite)) {
    const n = compterMots(p.texte);
    if (mots + n <= MOTS_MAX) {
      gardees.push(p);
      mots += n;
    }
  }
  gardees.sort((a, b) => a.ordre - b.ordre);
  const texte = gardees.map((p) => p.texte);
  if (demandeTexte) texte.push(demandeTexte);
  return texte.join(" ");
}

// ---------- le brief ----------

export function construireBrief(source: BriefSource, machine: Machine, date: string = DATE_EXPORT): BriefResponse {
  const prenom = (m: string | null): string => (m ? (source.prenomTechnicien(m) ?? "un collègue") : "un collègue");
  const visites = visitesDuBrief(source, machine.id, date);
  const debut12 = jourUtc(date) - 365;
  const visites12 = visites.filter((v) => jourUtc(v.date as string) >= debut12);
  const techniciens = (liste: Visit[]): string[] => [
    ...new Set(liste.map((v) => v.technicien).filter((t): t is string => t !== null)),
  ];

  const changements: Changement[] = [];
  for (const v of visites)
    for (const famille of changementsDe(v))
      changements.push({ famille, date: v.date as string, matricule: v.technicien });

  const repetee = pieceRepetee(changements, date);
  const tantQue = tantQueTuEsLa(source, machine, date);
  const nonReglee = panneNonReglee(visites);
  const sousContrat = source.clientSousContrat(machine.clientId);
  const aDemander = demande(machine, repetee);

  // Phrases, de la plus importante à la moins importante.
  const phrases: Phrase[] = [];
  if (repetee) {
    const piece = PIECES[repetee.famille];
    const pronom = piece.feminin ? "la" : "le";
    phrases.push({
      texte: `${majuscule(piece.def)} a été ${piece.feminin ? "changée" : "changé"} ${enLettres(repetee.fois)} fois en moins ${repetee.moinsDeSixMois ? "de six mois" : "d'un an"}, la dernière fois ${dateParlee(repetee.derniere, date)}. Cherche la cause plutôt que de ${pronom} changer encore.`,
      priorite: 1,
      ordre: 1,
    });
  }
  if (nonReglee)
    phrases.push({
      texte: `La panne ${dateParlee(nonReglee, date).replace(/^le /, "du ")} n'est pas réglée.`,
      priorite: 2,
      ordre: 2,
    });

  if (visites.length === 0) {
    phrases.push({
      texte: "Première visite sur cette machine : rien dans l'historique.",
      priorite: 3,
      ordre: 3,
    });
  } else if (visites12.length === 0) {
    phrases.push({
      texte: `Aucune visite depuis un an, la dernière date de ${dateParlee(visites[visites.length - 1].date as string, date)}.`,
      priorite: 3,
      ordre: 3,
    });
  } else {
    const techs = techniciens(visites12);
    const nVisites = visites12.length;
    const debutPhrase =
      nVisites === 1 ? "Une seule visite en un an sur cette machine" : `${majuscule(enLettres(nVisites))} visites en un an sur cette machine`;
    const suite =
      techs.length === 0
        ? ""
        : techs.length === 1
          ? `, par ${prenom(techs[0])}`
          : `, ${enLettres(techs.length)} techniciens différents`;
    phrases.push({ texte: `${debutPhrase}${suite}.`, priorite: 3, ordre: 3 });
  }

  const derniers = changements.filter((c) => jourUtc(c.date) >= debut12);
  const dernier = derniers[derniers.length - 1];
  const dejaDit = repetee !== null && dernier && dernier.famille === repetee.famille && dernier.date === repetee.derniere;
  if (dernier && !dejaDit)
    phrases.push({
      texte: `${majuscule(dateParlee(dernier.date, date))}, ${prenom(dernier.matricule)} a changé ${PIECES[dernier.famille].def}.`,
      priorite: 4,
      ordre: 4,
    });
  const avant = derniers.length >= 2 ? derniers[derniers.length - 2] : null;
  if (dernier && avant && avant.date !== dernier.date && !(repetee && avant.famille === repetee.famille))
    phrases.push({
      texte:
        avant.famille === dernier.famille
          ? `Avant, on avait changé la même pièce ${dateParlee(avant.date, date)}.`
          : `Avant, on avait changé ${PIECES[avant.famille].def} ${dateParlee(avant.date, date)}.`,
      priorite: 6,
      ordre: 5,
    });
  phrases.push({
    texte: sousContrat ? "Le client a un contrat de maintenance." : "Le client n'a pas de contrat de maintenance.",
    priorite: 7,
    ordre: 6,
  });
  if (tantQue) phrases.push({ texte: tantQue.phrase, priorite: 8, ordre: 7 });

  const texteALire = assembler(phrases, aDemander ? aDemander.phrase : null);

  const dernieres: BriefVisite[] = visites
    .filter((v) => v.type !== null)
    .slice(-3)
    .map((v) => ({
      date: v.date as string,
      technicien: v.technicien ? source.prenomTechnicien(v.technicien) : null,
      type: v.type as BriefVisite["type"],
      resultat: v.resultat,
      compteRendu: v.compteRendu,
      source: v.id,
    }));

  const piecesChangees: PieceChangee[] = changements.slice(-10).map((c) => ({
    piece: PIECES[c.famille].def.replace(/^(le |la |l')/, ""),
    date: c.date,
    technicien: c.matricule ? source.prenomTechnicien(c.matricule) : null,
  }));

  const faits: BriefFaits = {
    nbVisites12Mois: visites12.length,
    nbTechniciens12Mois: techniciens(visites12).length,
    piecesChangees,
    pieceRepetee: repetee
      ? {
          piece: PIECES[repetee.famille].def.replace(/^(le |la |l')/, ""),
          fois: repetee.fois,
          derniere: repetee.derniere,
          moinsDeSixMois: repetee.moinsDeSixMois,
        }
      : null,
    tantQueTuEsLa: tantQue,
    panneNonReglee: nonReglee,
    sousContrat,
  };

  return {
    machine: { id: machine.id, type: machine.type, marque: machine.marque },
    nbVisites: visites.length,
    nbTechniciens: techniciens(visites).length,
    visites: dernieres,
    faits,
    aDemander,
    texteALire,
  };
}

// ---------- ce que la route sert ----------

const erreur = (status: 400 | 404, code: string, message: string): ResultatBrief => ({
  status,
  body: { error: { code, message } },
});

function dateValide(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const t = Date.parse(s + "T00:00:00Z");
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === s;
}

/** Vérifie l'identifiant et la date, puis construit le brief. */
export function briefDeLaMachine(source: BriefSource, id: string, date?: string | null): ResultatBrief {
  if (!/^EQ-\d{1,12}$/.test(id))
    return erreur(400, "identifiant_invalide", "Ce numéro de machine n'est pas valide. Il ressemble à EQ-116983.");
  const jour = date === undefined || date === null || date === "" ? DATE_EXPORT : date;
  if (!dateValide(jour)) return erreur(400, "date_invalide", "La date n'est pas valide. Écris-la ainsi : 2026-12-01.");
  const machine = source.getMachine(id);
  if (!machine) return erreur(404, "machine_inconnue", briefMachineInconnue().texteALire);
  return { status: 200, body: construireBrief(source, machine, jour) };
}
