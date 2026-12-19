// Types of every input and output of docs/API.md (v1). Keep in step with that file.
// An unknown field is `null`, never an invented value.

/**
 * Who computed, the same rule for every route.
 * "mac": every AI model used for this answer ran on the Mac, or the whole site runs on the Mac.
 * "cloud": anything else. A computation made online never says "mac".
 */
export type Moteur = "mac" | "cloud";
/** "modele_local": a model on the Mac. "claude": a model online. "regles": no model read the text. */
export type MoteurDetail = "modele_local" | "claude" | "regles";
export type Gravite = "P1" | "P2" | "P3";

export interface ApiError {
  error: { code: string; message: string };
}
export type ApiErrorCode = "audio_trop_long" | "audio_illisible" | "trop_de_demandes" | (string & {});

/** GET /api/health */
export interface HealthResponse {
  ok: true;
  commit: string;
}

/** GET /api/moteur */
export interface MoteurResponse {
  moteur: Moteur;
  moteurDetail?: MoteurDetail;
  macJoignable: boolean;
  /** The Mac works, but for the stage computer only. */
  macOccupe?: boolean;
  /** Seconds of voice the Mac accepts from this caller: more for the stage computer. */
  voixMaxS?: number;
  /** Age of this answer about the Mac. Up to 5 s: the answer of each route is always exact. */
  verifieIlYaMs?: number;
}

// ---------- POST /api/appels ----------

/** One source read for an answer. Every number is measured during the request. */
export interface Etape {
  /** "Transcription", "Fiche", "Clients", "Machines", "Visites", "Gravité". */
  source: string;
  /** One short French sentence, ready to display. */
  detail: string;
  /** Rows of the source, or `null` when it is not a table. */
  lignes: number | null;
  dureeMs: number;
}

/** This JSON body, or `multipart/form-data` with `audio`, and `enCours`, `fiche` and `lecons` as text fields. */
export interface AppelsRequestTexte {
  texte: string;
  /** True while the caller is still talking: rules only, no language model. */
  enCours?: boolean;
  /** With `enCours`: the last `fiche` received. A cell then changes only when the call contradicts it. */
  fiche?: Fiche;
  /** Lessons drawn from corrections. Only a corrected severity counts here, and only its `regle` is read. */
  lecons?: Lecon[];
}

export interface FicheClient {
  id: string;
  nom: string;
  ville: string | null;
  sousContrat: boolean;
}
export interface FicheMachine {
  id: string;
  type: string | null;
  marque: string | null;
}
export interface Fiche {
  client: FicheClient | null;
  machine: FicheMachine | null;
  symptome: string | null;
}
/** One answer of a model that the code did not keep. */
export interface Refus {
  /** The first four in a call, the last three in a report. */
  champ: "client" | "machine" | "marque" | "symptome" | "resultat" | "cause" | "texte";
  /** What the model had written: 60 characters at most, without tags nor links. */
  propose: string;
  /** One short French sentence, ready to display. */
  raison: string;
}
export interface GraviteProposee {
  niveau: Gravite;
  raisons: string[];
}
/** For the person on the phone, who decides to offer it again. Prome sends nothing. */
export interface ContratEchu {
  /** Last day of the contract, "YYYY-MM-DD". */
  depuis: string;
  formule: "Essentiel" | "Confort" | "Premium";
  prixAnnuelHt: number;
}
export interface AppelsResponse {
  moteur: Moteur;
  /** Who filled the form. With a voice, the Mac has also written the text: see `etapes`. */
  moteurDetail?: MoteurDetail;
  /** Same value as in the request. */
  enCours: boolean;
  transcription: string;
  fiche: Fiche;
  gravite: GraviteProposee;
  /** One question for each empty cell. During the call, only the questions that offer a choice. */
  questionsAPoser: string[];
  /** The contract of the recognised client has ended and was not signed again. Absent in every other case. */
  contratEchu?: ContratEchu;
  /** What the model proposed and the code dropped. Empty: everything was kept. Absent: no model read this call. */
  refus?: Refus[];
  /** What was read to answer, in order. */
  etapes: Etape[];
}

// ---------- POST /api/propositions ----------

export interface PropositionsRequest {
  fiche: Fiche;
  /** `transcription` of `POST /api/appels`, 2 000 characters at most. Only read to find similar breakdowns when `fiche.symptome` is empty. */
  transcription?: string;
  /** Lessons drawn from corrections. Only `regle` is read: the verdict is computed again. */
  lecons?: Lecon[];
  /** "YYYY-MM-DD". Optional, default 2026-12-01 (export day). Visits of that day or later are never read. */
  date?: string;
  /** "HH:MM-HH:MM", for example "08:00-10:00". Optional: without it the planning slot is not checked. */
  creneau?: string;
}
export interface PieceMagasin {
  site: string;
  quantite: number;
}
export interface PieceCamion {
  matricule: string;
  prenom: string;
  site: string;
  quantite: number;
}
export type StatutDisponibilite = "magasin" | "camion" | "autre_site" | "indisponible";
export interface PieceDisponibilite {
  statut: StatutDisponibilite;
  /** One short French sentence, ready to display. */
  texte: string;
}
export interface PieceProposee {
  ref: string;
  libelle: string;
  /** Past cases of this machine type and brand where this part was the one used. */
  casSemblables: number;
  /** Past cases of this machine type, other brands, with a part of the same family. 0 when Prome has not kept that lesson. */
  casAutresMarques: number;
  /** Store of the client's site. */
  magasin: PieceMagasin;
  /** The other site's store. */
  autreSite: PieceMagasin;
  /** Vans holding the part, only technicians present that day. */
  camions: PieceCamion[];
  disponibilite: PieceDisponibilite;
}
export interface TechnicienPropose {
  matricule: string;
  prenom: string;
  raisons: string[];
}
/** Why the fault is said to come back on this machine. */
export interface Recurrence {
  /** `90_jours`: a finished breakdown in the 90 days before. `piece_repetee`: same part family replaced twice or more within 12 months. */
  regle: "90_jours" | "piece_repetee";
  /** One French sentence, ready to display, for example "Pompe de vidange changée 3 fois entre novembre 2025 et avril 2026". */
  motif: string;
  /** Number of replacements of the part family (0 for `90_jours`). */
  nombre: number;
}
export type TypeOption = "piece_a_bord" | "habitude" | "niveau" | "charge";
/** One way to staff the visit. The planner chooses. `technicien` of the response is the advised one. */
export interface OptionTechnicien {
  /**
   * `piece_a_bord`: a probable part is in the van. `habitude`: most finished breakdowns on this type of machine in 12 months.
   * `niveau`: a senior. `charge`: only for the advised person when nobody has a part on board and they win nothing else.
   * One person winning several gets one card, with the first type in this order.
   */
  type: TypeOption;
  /** One option only, always the same person as `technicien`. */
  conseille: boolean;
  /** A list, so that a pair can be offered later. One person today. */
  techniciens: { matricule: string; prenom: string }[];
  /** Facts only: never a rate, a score or a promise of success. */
  raisons: string[];
  /** A limit to tell the planner, or `null`. */
  limite: string | null;
}
export interface PropositionsResponse {
  moteur: Moteur;
  /** Day the proposal is computed for. Only visits before it were read. */
  date: string;
  pieces: PieceProposee[];
  technicien: TechnicienPropose | null;
  /** 1 to 3 choices of technician, the advised one first. Empty when `technicien` is `null`. */
  options: OptionTechnicien[];
  /** Past cases of this machine type and brand. */
  casSemblables: number;
  /** The fault comes back on this machine, with the reason, or `null`. */
  recurrence: Recurrence | null;
  /** Lessons that changed, or could change, this proposal. */
  leconsAppliquees: LeconAppliquee[];
  /** Why `pieces` or `technicien` is empty, or `null`. */
  raison: string | null;
  /** Who found `pannesSemblables`: the Mac by meaning ("modele_local"), or the words of the client ("regles"). */
  moteurDetail?: MoteurDetail;
  /** Past breakdowns that sound like what the caller says, 3 at most, closest first. Shown as facts: they do not change `pieces`. */
  pannesSemblables?: PanneSemblable[];
  /** What was read to answer, in order. Same format as `POST /api/appels`. */
  etapes?: Etape[];
}
/** One breakdown of the past, settled by changing a part. */
export interface PanneSemblable {
  /** Visit number in the dataset. */
  visite: string;
  date: string;
  machine: FicheMachine;
  /** The words of that client, as they were written down. */
  motsDuClient: string;
  /** The part that settled it. `poseeLe`: the same day, or the day of the return visit when it had to be ordered. */
  piece: { ref: string; libelle: string; poseeLe: string };
}
export interface LeconAppliquee {
  id: string;
  texte: string;
  statut: StatutLecon;
  /** True when it changed this list of parts. False for a part the exam did not keep, and for a severity. */
  appliquee: boolean;
  /** Severity asked by a person on calls like this one, or `null`. */
  gravite: Gravite | null;
}

// ---------- GET /api/machines/{id}/brief ----------

export type TypeVisite =
  | "depannage"
  | "revisite"
  | "controle_etancheite"
  | "preventive"
  | "installation"
  | "visite_devis";
export type ResultatVisite = "resolu" | "piece_a_commander" | "non_resolu" | "devis_a_faire";

export interface BriefVisite {
  date: string;
  technicien: string | null;
  type: TypeVisite;
  resultat: ResultatVisite | null;
  compteRendu: string | null;
  /** Visit number in the dataset. */
  source: string;
}
export interface BriefADemander {
  champ: string;
  /** The sentence to say to the technician. */
  phrase: string;
  /** Why this information matters. */
  raison: string;
}
export interface PieceChangee {
  /** Common name, never the reference. */
  piece: string;
  date: string;
  /** First name only. */
  technicien: string | null;
}
export interface TantQueTuEsLa {
  machineId: string;
  type: string | null;
  nbPannes: number;
  /** The sentence the technician can hear. Always filled, even when it did not fit in `texteALire`. */
  phrase: string;
}
export interface BriefFaits {
  nbVisites12Mois: number;
  nbTechniciens12Mois: number;
  /** Oldest first, the last 10 at most. */
  piecesChangees: PieceChangee[];
  /** Same part changed at least twice within 12 months (last change under 12 months old), or `null`. */
  pieceRepetee: { piece: string; fois: number; derniere: string; moinsDeSixMois: boolean } | null;
  /** Another machine of the same client with at least 2 finished breakdowns in the 12 months before. */
  tantQueTuEsLa: TantQueTuEsLa | null;
  /** Date of the last breakdown call that was never settled, or `null`. */
  panneNonReglee: string | null;
  sousContrat: boolean;
}
export interface BriefResponse {
  machine: FicheMachine;
  /** All visits before the brief date (data starts 2024-12-01). */
  nbVisites: number;
  nbTechniciens: number;
  /** The last 3, oldest first, most recent last. Technician = first name. */
  visites: BriefVisite[];
  faits: BriefFaits;
  aDemander: BriefADemander | null;
  /** At most 60 words, built from the facts without any AI model. */
  texteALire: string;
}

// ---------- GET and POST /api/dossiers ----------

/** What the planner accepted. Every id must exist in the dataset. */
export interface DossierRequest {
  machineId: string;
  /** "YYYY-MM-DD". One file per machine and day: accepting again replaces it. */
  date: string;
  creneau?: string | null;
  symptome?: string | null;
  gravite?: Gravite | null;
  /** Employee number, for example "E073". */
  technicien?: string | null;
  /** Part references, 3 at most. */
  pieces?: string[];
}
export interface Dossier {
  machine: FicheMachine;
  client: FicheClient | null;
  date: string;
  creneau: string | null;
  symptome: string | null;
  gravite: Gravite | null;
  technicien: { matricule: string; prenom: string } | null;
  pieces: { ref: string; libelle: string }[];
  /** ISO date and time. */
  accepteLe: string;
  /** Opens the technician screen on this machine, with or without the Mac. */
  lien: string;
}
export interface DossiersResponse {
  /** Always "mac": the files live there. Without it, the route answers 503 `mac_injoignable`. */
  moteur: "mac";
  /** Newest first. One file after a POST. */
  dossiers: Dossier[];
}
/** The body of the 503. `lien` is `null` when the request names no machine and date. */
export interface DossiersIndisponibles extends ApiError {
  lien: string | null;
}

// ---------- POST /api/decisions ----------

export type ChampDecision = "gravite" | "piece" | "technicien";
export interface DecisionRequest {
  champ: ChampDecision;
  propose: string;
  decide: string;
  raison: string;
  fiche: Fiche;
}
export type StatutLecon = "gardee" | "rejetee" | "pas_assez_de_cas" | "regle_humaine";

/** Corrected part: on this machine type and brand, when the client says all these words, show this part first. */
export interface RegleMotPiece {
  type: "piece";
  typeMachine: string;
  marque: string;
  /** One precise word, or the words that only say something together. */
  mots: string[];
  ref: string;
}
/** Corrected severity: on this machine type, when the client says all these words. Never scored. */
export interface RegleGravite {
  type: "gravite";
  typeMachine: string | null;
  mots: string[];
  niveau: Gravite;
}
export type RegleLecon = RegleMotPiece | RegleGravite;

export interface Lecon {
  id?: string;
  texte: string;
  statut: StatutLecon;
  /** Measured rate without and with the rule, 0 to 1, or `null` (human rule, or no case). */
  avant: number | null;
  apres: number | null;
  nbCasTestes: number | null;
  /** To send back in `lecons` of `POST /api/propositions`. Only lessons drawn from a correction have one. */
  regle?: RegleLecon | null;
}

/** `regle_connue`: a belief of the trade. `trouvee_seule`: chosen by Prome in our list of ideas. `correction`: from a human decision. */
export type SourceLecon = "regle_connue" | "trouvee_seule" | "correction";

/** One line of the journal. */
export interface LeconJournal extends Lecon {
  id: string;
  source: SourceLecon;
  /** What is compared, written before the test. */
  mesure: string;
  /** Gap declared before the test, 0 to 1. `null`: human rule, no score. */
  ecartAttendu: number | null;
  /** One standard error of the gap, 0 to 1. */
  incertitude: number | null;
  /** The gap a rule must beat, 0 to 1: a multiple of `incertitude` that rises with the number of rules tested. */
  barre: number | null;
  /** Why this verdict, ready to display. */
  motif: string;
  /**
   * The last three months alone. They belong to year 2: they can remove a rule, not prove it.
   * `confirme`: true above the bar alone, null when too short to say, false when no gap is left.
   */
  retest: { avant: number; apres: number; incertitude: number; nbCas: number; confirme: boolean | null } | null;
  regle: RegleLecon | null;
  /** What the verdict does not prove, ready to display, or `null`. */
  limite: string | null;
}
export interface DecisionResponse {
  lecon: LeconJournal;
  calcul: Calcul;
}

/** Proof that the result was computed now. */
export interface Calcul {
  /** ISO date and time of the computation. */
  faitLe: string;
  dureeMs: number;
  /** Visits read in the two files of the dataset, without duplicates. */
  visitesLues: number;
}

// ---------- GET /api/apprentissage ----------

export interface PointCourbe {
  /** For example "2024-T4". */
  trimestre: string;
  /** Share of breakdowns whose part was in the 3 probable parts, 0 to 1. */
  top3: number;
  /** Same, with the lessons Prome kept. `null` before it learned them (end of year 1). */
  top3AvecLecons: number | null;
  nbCas: number;
}
export interface PointCourbeMois extends Omit<PointCourbe, "trimestre"> {
  /** For example "2024-12". */
  mois: string;
}
/** One idea Prome tried on year 1. Its gap was never measured on year 2, unless `retenue`. */
export interface IdeeEssayee {
  id: string;
  texte: string;
  /** 1, then 2 when a first idea was kept and the others are tried again on top of it. */
  tour: number;
  ecart: number;
  incertitude: number;
  retenue: boolean;
}
export interface RechercheSeule {
  /** Ready to display. */
  phrase: string;
  nbEssais: number;
  /** How many times the uncertainty a gap must reach. Rises with the number of tries. */
  barre: number;
  casAppris: number;
  casCompares: number;
  idees: IdeeEssayee[];
}
export interface ApprentissageResponse {
  courbe: PointCourbe[];
  courbeMois: PointCourbeMois[];
  lecons: LeconJournal[];
  recherche: RechercheSeule;
  calcul: Calcul;
}

// ---------- POST /api/apprentissage/examen ----------

/** Either the `id` of a line of the journal, or the `regle` of a correction. */
export interface ExamenRequest {
  id?: string;
  regle?: RegleLecon;
}
export interface ExamenResponse {
  lecon: LeconJournal;
  calcul: Calcul;
}

// ---------- GET /api/decisions/direction ----------

/** The decision card of DESIGN.md, part 4. */
export interface CarteDecision {
  salle: string;
  espace: "service_client" | "technicien" | "logistique" | "direction";
  contexte: { label: string; docId: string }[];
  detection: string;
  preuves: { texte: string; valeur?: string }[];
  recommandation: string;
  gain?: string;
  gain_type?: "mesure" | "estime";
  suivi: string;
  statut: "en_attente" | "acceptee" | "modifiee" | "refusee";
  raison_du_refus?: string;
  regle_source?: string;
  effet_mesure?: string;
}

/** One effect: a number of returns avoided in a year, and the sentence that explains it. */
export interface EffetDecision {
  retours: number;
  phrase: string;
}

export interface PieceDecision {
  ref: string;
  libelle: string;
  /** "frigoriste" or "cuisine": the list is the same for every technician of a trade. */
  metier: "frigoriste" | "cuisine";
  prixAchatHt: number;
  /** Vans that receive the part. */
  nbCamions: number;
  /** Cost of the part in those vans (price times vans). */
  coutHt: number;
  /** Demands for this part by this trade in year 1 (the reason it was chosen). */
  demandesAn1: number;
  /** Returns avoided in year 2, with immediate replacement. */
  retoursEvites: number;
}

export interface DecisionDirectionResponse {
  moteur: Moteur;
  carte: CarteDecision;
  effets: { ideal: EffetDecision; avecRuptures: EffetDecision; prudent: EffetDecision };
  /** Parts bought, best ratio first. */
  pieces: PieceDecision[];
  budget: { plafondHt: number; coutHt: number; nbCouples: number; nbPieces: number; nbCamions: number };
  /** Everything measured on year 2, never used to choose the list. */
  mesures: {
    anneeApprentissage: { debut: string; fin: string };
    anneeMesure: { debut: string; fin: string };
    /** Parts of the kit target actually on board when asked: served / asked. */
    kitPresent: { servies: number; demandes: number; taux: number };
    /** Any asked part actually on board: served / asked. */
    demandePresente: { servies: number; demandes: number; taux: number };
    achatRemplacementsHt: number;
  };
  limites: string[];
}

// ---------- GET /api/harness ----------

/** One tool of the company. `branche`: read today, from the files of the event. `prevu`: not connected, nothing is read. */
export interface OutilHarness {
  id: string;
  nom: string;
  /** The system it comes from at Brévane, and the file read today. */
  systeme: string;
  etat: "branche" | "prevu";
  droit: "lecture";
  /** Rows counted now. `null`: not a table, or not connected. */
  lignes: number | null;
  usage: string;
}
/** `seul`: Prome does it. `humain`: only a person decides. `jamais`: no route can do it. */
export type NiveauDroit = "seul" | "humain" | "jamais";
export interface DroitHarness {
  action: string;
  niveau: NiveauDroit;
  raison: string;
}
export interface ControleHarness {
  id: string;
  nom: string;
  empeche: string;
}
export interface EchecExamen {
  id: string;
  famille: string;
  /** The words of the case. */
  dit: string;
  /** What was expected, and what came back. */
  ecart: string;
}
/** The standing exam, sat again at each request. */
export interface ExamenHarness {
  /** ISO date and time. */
  faitLe: string;
  dureeMs: number;
  cas: number;
  justes: number;
  /** Calls where a client was given although it is another one, or nobody can tell. */
  mauvaisClients: number;
  /** Parts in a report that were not changed nor ordered, or are not in the catalogue. */
  piecesInventees: number;
  familles: { nom: string; cas: number; justes: number }[];
  /** Every case that failed. */
  echecs?: EchecExamen[];
}
// ---------- GET /api/pertes ----------

/** One way money leaves the company, counted on their files, at their prices, excluding tax. Never what Prome brings back. */
export interface Fuite {
  id: "deplacements_retour" | "main_oeuvre_retour" | "jamais_facture" | "contrats_echus";
  nom: string;
  /** Whole euros. */
  montant: number;
  nombre: number;
  /** What `nombre` counts: "retours", "visites", "contrats". */
  unite: string;
  /** How it is counted, in words a company head can read. */
  formule: string;
  /** Files read. */
  source: string[];
  /** What this number does not prove. Always shown next to it. */
  limite: string;
  premierPas: {
    /** "aujourdhui": Prome does it now. "prevu": it does not yet. */
    etat: "aujourdhui" | "prevu";
    texte: string;
  };
  /** The steps of the count, in order. */
  details: { nom: string; montant: number; nombre: number | null }[];
}

interface ClientListe {
  id: string;
  nom: string;
  ville: string | null;
}
export interface VisiteAFacturer {
  visite: string;
  client: ClientListe;
  site: string;
  type: "depannage" | "revisite" | "controle_etancheite" | (string & {});
  date: string;
  /** Last day to send the invoice: six weeks after the visit. */
  dateLimite: string;
  montantHt: number;
}
export interface ContratAReproposer {
  contrat: string;
  client: ClientListe;
  formule: string;
  /** Last day of the contract. */
  depuis: string;
  prixAnnuelHt: number;
  /** Calls and visits after the end of the contract, inside the period. */
  appels: number;
  visites: number;
  dernierAppel: string;
}
export interface ContratARenouveler {
  contrat: string;
  client: ClientListe;
  formule: string;
  /** Last day covered if nothing is signed. */
  echeance: string;
  /** The conditions ask for the proposal one month before the end. May already be past. */
  proposerAvant: string;
  prixAnnuelHt: number;
}
/** `nombre` and `montant` count every line. `lignes`: the 20 largest. */
export interface ListeLundi<T> {
  titre: string;
  nombre: number;
  montant: number;
  /** What to know before acting on the list. */
  note: string;
  lignes: T[];
}

export interface PertesResponse {
  moteur: Moteur;
  /** When this server counted, and how long it took. */
  calculeLe: string;
  dureeMs: number;
  periode: { debut: string; fin: string };
  /** The day the lists are made for: the export of the files. */
  dateReference: string;
  /** To show wherever `total` is shown. */
  avertissement: string;
  /** What the board asked for: a yearly result. Not comparable with `total`, which is a value at list prices. */
  objectif: { montant: number; texte: string; source: string };
  /** The sum of the `montant` of `fuites`. */
  total: { montant: number; texte: string };
  /** The returns, leaks 1 and 2 together. `part`: 0 to 1, of `total`. */
  partRetours: { montant: number; part: number; texte: string };
  fuites: Fuite[];
  aFaireLundi: {
    visitesAFacturer: ListeLundi<VisiteAFacturer>;
    contratsAReproposer: ListeLundi<ContratAReproposer>;
    contratsARenouveler: ListeLundi<ContratARenouveler>;
  };
  /** The rule of the count, tried on every real invoice of a visit, 24 months. */
  controle: {
    factures: number;
    justes: number;
    /** 0 to 1. */
    taux: number;
    parSite: { site: string; factures: number; justes: number; taux: number }[];
    texte: string;
  };
}

export interface HarnessResponse {
  outils: OutilHarness[];
  droits: DroitHarness[];
  controles: ControleHarness[];
  examen: ExamenHarness;
}

// ---------- POST /api/comptes-rendus ----------

export type ResultatCompteRendu = "resolu" | "piece_a_commander" | "non_resolu" | "devis_a_faire";

/** One reference the technician may mean. */
export interface PieceCandidate {
  ref: string;
  libelle: string;
  /** Why this one: « Déjà posée sur cette machine le 10 avril ». */
  raison: string;
}

/** A part said by its name. `ref` is `null` while several references are possible: the technician picks. */
export interface CompteRenduPiece {
  ref: string | null;
  /** The name of the part as the technician says it: « Pompe de vidange ». */
  libelle: string;
  certitude: "sure" | "a_confirmer";
  /** 3 at most. One only when `certitude` is `sure`. */
  candidats: PieceCandidate[];
}

export interface CompteRendu {
  resultat: ResultatCompteRendu | null;
  piece: CompteRenduPiece | null;
  /** A second part, a third... when several were changed. */
  autresPieces: CompteRenduPiece[];
  dureeMin: number | null;
  /** The origin of the fault, in the words of the technician. */
  cause: string | null;
  /** One or two clean sentences. Nothing that was not said. */
  texte: string;
  /** At most one: the most important missing answer. */
  questionsAPoser: string[];
}

/** `{ "texte": "...", "machineId": "EQ-..." }`, or `multipart/form-data` with `audio` and `machineId`. */
export interface ComptesRendusRequestTexte {
  texte: string;
  machineId: string;
}

export interface ComptesRendusResponse {
  moteur: Moteur;
  /** Who read the dictation. */
  moteurDetail?: MoteurDetail;
  /** Never saved before the technician validates it. */
  statut: "a_valider";
  machineId: string;
  transcription: string;
  compteRendu: CompteRendu;
  /** Orders hidden in the dictation, ignored. Empty most of the time. */
  signalements: string[];
  /** What the model proposed and the code dropped. Empty: everything was kept. Absent: no model read this dictation. */
  refus?: Refus[];
  etapes: Etape[];
}

// ---------- GET /api/techniciens/{matricule} ----------

export interface VisiteDuJour {
  /** Planning number, or `appel-EQ-...` for a visit the planner has just sent. */
  id: string;
  /** "08:00-10:00". `null`: not in the planning file yet. */
  creneau: string | null;
  client: { id: string; nom: string; ville: string | null };
  machine: FicheMachine | null;
  /** "depannage", "revisite", "preventive"... as in the planning file. */
  type: string;
  priorite: string | null;
  statut: string;
  /** The part this return visit was waiting for. */
  pieceAttendue: { ref: string; libelle: string } | null;
  /** The note of the planner, in French. */
  note: string | null;
}
export interface PieceDuCamion {
  ref: string;
  libelle: string;
  quantite: number;
  /** Target of the van kit of 2019. 0: not in the kit. */
  cible: number;
}
export interface JourneeResponse {
  technicien: { matricule: string; prenom: string; site: string; metier: "froid" | "cuisine" };
  date: string;
  /** The roster says that this person works that day. */
  present: boolean;
  /** Planned visits, in order. */
  visites: VisiteDuJour[];
  /** Only with `?machine=`: the visit the planner has just sent. */
  visiteEnvoyee: VisiteDuJour | null;
  /** What the files say is in the van. The technician corrects it on the phone. */
  camion: PieceDuCamion[];
  /** Every part that can be added to the van. */
  catalogue: { ref: string; libelle: string }[];
  /** Colleagues of the same site on duty that day. */
  collegues: { matricule: string; prenom: string }[];
}

// ---------- POST /api/questions ----------

export interface QuestionRequest {
  /** 500 letters at most. */
  texte: string;
  /** The machine in front of the technician: « comment je répare ça ? ». */
  machineId?: string;
}
export interface PieceVue {
  /** `null` when no brand was said: the count covers several references. */
  ref: string | null;
  libelle: string;
  cas: number;
}
export interface QuestionResponse {
  /** What Prome understood. Empty cells were not said. */
  compris: { type: string | null; marque: string | null; symptome: string | null };
  /** Past repairs counted. */
  nbCas: number;
  /** True: only repairs of the same breakdown. False: every repair of this machine type. */
  memePanne: boolean;
  /** The parts that settled them, most frequent first, 3 at most. */
  pieces: PieceVue[];
  /** Past visits that sound like the question, with the words of the colleague. */
  exemples: (PanneSemblable & { compteRendu: string | null })[];
  /** What is missing to answer better, or `null`. */
  question: string | null;
}
