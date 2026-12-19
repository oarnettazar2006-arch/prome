// Shapes of the prepared dataset (see prepare.mjs). Dates are "YYYY-MM-DD".

export type Site = "Gennevilliers" | "Vénissieux";

export interface Client {
  id: string;
  nom: string;
  enseigne: string | null;
  segment: string | null;
  adresse: string | null;
  cp: string | null;
  ville: string | null;
  siret: string | null;
  site: Site;
  actif: boolean;
  /** An active maintenance contract exists (contrats_maintenance.csv, statut "actif"). */
  sousContrat: boolean;
  /** Other client ids that share this SIRET (duplicate fiches). */
  memeSiret: string[];
}

export interface ClientCandidat {
  client: Client;
  /** 0 to 1. Never a forced choice: read the list. */
  score: number;
}

export interface Machine {
  id: string;
  clientId: string;
  site: Site;
  type: string | null;
  marque: string | null;
  modele: string | null;
  miseEnService: string | null;
  venduParBrevane: boolean;
  fluide: string | null;
  chargeKg: number | null;
  contratId: string | null;
  dernierControle: string | null;
  localisation: string | null;
}

export type TypeVisite =
  | "depannage"
  | "revisite"
  | "controle_etancheite"
  | "preventive"
  | "installation"
  | "visite_devis";
export type StatutVisite = "terminee" | "client_absent" | "annulee";
export type ResultatVisite = "resolu" | "piece_a_commander" | "non_resolu" | "devis_a_faire";

export interface PieceUtilisee {
  ref: string;
  quantite: number;
  origine: string;
}

export interface Visit {
  /** Paris: INT-IDF-..., Lyon: LYyy-nnnn. */
  id: string;
  site: Site;
  clientId: string | null;
  /** Null for a Lyon bon without machine id: read `machineTexte`. */
  machineId: string | null;
  machineTexte: string | null;
  type: TypeVisite | null;
  priorite: string | null;
  canal: string | null;
  /** Request date (time of day dropped). */
  dateDemande: string | null;
  /** Visit date. */
  date: string | null;
  symptome: string | null;
  /** Matricule. Null when unknown, or when Lyon initials are ambiguous. */
  technicien: string | null;
  /** Lyon initials kept when they do not designate exactly one technician. */
  initiales: string | null;
  /** Possible matricules when `initiales` is ambiguous (empty otherwise). */
  candidats: string[];
  dureeMin: number | null;
  trajetMin: number | null;
  statut: StatutVisite | null;
  resultat: ResultatVisite | null;
  codePanne: string | null;
  compteRendu: string | null;
  /** "papier" or "app" (Paris only). */
  rapport: string | null;
  contratId: string | null;
  origine: string | null;
  /** Part references (FAMILLE-MARQUE-NUMERO) cited in the compte rendu. */
  piecesCitees: string[];
  /** Parts logged in pieces_utilisees.csv. */
  pieces: PieceUtilisee[];
}

export type Formule = "Essentiel" | "Confort" | "Premium";

/** One line of contrats_maintenance.csv. A client has one contract at most. */
export interface Contract {
  id: string;
  clientId: string;
  formule: Formule;
  debut: string;
  /** "expresse": the contract stops at its end date when the client does not sign again. */
  reconduction: "tacite" | "expresse";
  prixAnnuelHt: number;
  nbMachines: number;
  /** Last day covered. Null while the contract runs. */
  fin: string | null;
  statut: "actif" | "échu non renouvelé" | "résilié";
  dernierRenouvellement: string | null;
}

/** Invoices of both sites, amounts excluding tax. */
export interface Invoices {
  /** Amount by visit id. A visit has one invoice at most. */
  byVisit: Map<string, number>;
  /** Lyon invoices of a visit without the number of the bon. */
  withoutVisit: { clientId: string; date: string; montantHt: number }[];
  /** Yearly invoices of the contracts. */
  contracts: { clientId: string; date: string }[];
}

export interface Part {
  ref: string;
  libelle: string;
  famille: string;
  marque: string;
  prixAchatHt: number | null;
  prixVenteHt: number | null;
}

export interface MagasinStock {
  site: Site;
  quantite: number;
  seuilReappro: number | null;
}
export interface CamionStock {
  matricule: string;
  prenom: string | null;
  site: Site | null;
  quantite: number;
  cible: number | null;
}
/** One line of stock_vehicules.csv. */
export interface VanStockLine {
  matricule: string;
  ref: string;
  quantite: number;
  cible: number | null;
}
export interface PartLocations {
  ref: string;
  /** Always both stores, quantity 0 when out of stock. */
  magasins: MagasinStock[];
  /** Vans holding at least one unit. */
  camions: CamionStock[];
}

export interface Technician {
  matricule: string;
  prenom: string;
  nom: string;
  initiales: string;
  poste: string;
  site: Site;
  niveau: string | null;
  dateEntree: string | null;
  dateSortie: string | null;
  actif: boolean;
}

export type PresenceStatut = "travail" | "conge" | "maladie" | "formation";
export interface Presence {
  statut: PresenceStatut;
  astreinte: boolean;
}

export interface PlannedVisit {
  id: string;
  date: string;
  creneau: string;
  site: Site;
  clientId: string;
  clientNom: string;
  machineId: string | null;
  type: string;
  priorite: string | null;
  technicien: string | null;
  statut: string;
  pieceAttendue: string | null;
  origine: string | null;
  notes: string | null;
}
