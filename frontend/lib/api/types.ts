// Types of every input and output of docs/API.md (v1). Keep in step with that file.
// An unknown field is `null`, never an invented value.

export type Moteur = "mac" | "cloud";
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
  macJoignable: boolean;
}

// ---------- POST /api/appels ----------

/** `multipart/form-data` with an `audio` field, or this JSON body. */
export interface AppelsRequestTexte {
  texte: string;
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
export interface GraviteProposee {
  niveau: Gravite;
  raisons: string[];
}
export interface AppelsResponse {
  moteur: Moteur;
  transcription: string;
  fiche: Fiche;
  gravite: GraviteProposee;
  /** Filled when the client is in doubt (`fiche.client` is then `null`). */
  questionsAPoser: string[];
}

// ---------- POST /api/propositions ----------

export interface PropositionsRequest {
  fiche: Fiche;
  lecons: Lecon[];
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
export interface PieceProposee {
  ref: string;
  libelle: string;
  casSemblables: number;
  magasin: PieceMagasin;
  camions: PieceCamion[];
}
export interface TechnicienPropose {
  matricule: string;
  prenom: string;
  raisons: string[];
}
export interface PropositionsResponse {
  pieces: PieceProposee[];
  technicien: TechnicienPropose | null;
  casSemblables: number;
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
export interface BriefFaits {
  nbVisites12Mois: number;
  nbTechniciens12Mois: number;
  /** Oldest first, the last 10 at most. */
  piecesChangees: PieceChangee[];
  /** Same part changed at least twice in under 6 months, or `null`. */
  pieceRepetee: { piece: string; fois: number; derniere: string } | null;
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

// ---------- POST /api/comptes-rendus ----------

export interface CompteRenduRequestTexte {
  texte: string;
  machineId: string;
}
export interface CompteRendu {
  resultat: ResultatVisite;
  piece: string | null;
  dureeMin: number | null;
  texte: string;
}
export interface ComptesRendusResponse {
  moteur: Moteur;
  compteRendu: CompteRendu;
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
export type StatutLecon = "gardee" | "rejetee" | "regle_humaine";
export interface Lecon {
  texte: string;
  statut: StatutLecon;
  /** Measured top-3 rate before and after, or `null` (human rule). */
  avant: number | null;
  apres: number | null;
  nbCasTestes: number | null;
}
export interface DecisionResponse {
  lecon: Lecon;
}

// ---------- GET /api/apprentissage ----------

export interface PointCourbe {
  /** For example "2024-T4". */
  trimestre: string;
  top3: number;
  nbCas: number;
}
export interface ApprentissageResponse {
  courbe: PointCourbe[];
  lecons: Lecon[];
}
