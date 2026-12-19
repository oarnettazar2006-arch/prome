// Builds the compact files the engine reads. Run: npm --prefix frontend run data
// Reads ../data (event dataset, never modified), writes lib/data/generated/*.json.
// No phone number and no email address is written.
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { readCsv } from "./csv.mjs";

const DATA = fileURLToPath(new URL("../../../data/", import.meta.url));
const OUT = fileURLToPath(new URL("./generated/", import.meta.url));
mkdirSync(OUT, { recursive: true });

const PARIS = "Gennevilliers";
const LYON = "Vénissieux";

const csv = (p, d = ",") => readCsv(DATA + p, d);
const num = (s) => {
  const t = String(s ?? "").trim().replace(/\s/g, "").replace(",", ".");
  if (t === "") return null;
  const v = Number(t);
  return Number.isFinite(v) ? v : null;
};
const nz = (s) => {
  const t = String(s ?? "").trim();
  return t === "" ? null : t;
};

/** dd/mm/yy, dd/mm/yyyy or yyyy-mm-dd (with optional time) -> "YYYY-MM-DD" or null. */
function isoDate(s) {
  const t = String(s ?? "").trim();
  let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})/.exec(t);
  if (m) {
    const y = m[3].length === 2 ? "20" + m[3] : m[3];
    return `${y}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  }
  return null;
}
/** Date and time -> "YYYY-MM-DD HH:MM" (time kept when present). */
function isoDateTime(s) {
  const d = isoDate(s);
  if (!d) return null;
  const m = /(\d{1,2}):(\d{2})/.exec(String(s));
  return m ? `${d} ${m[1].padStart(2, "0")}:${m[2]}` : d;
}
/** "1h42", "0h48", "58" -> minutes. */
function lyonMinutes(s) {
  const t = String(s ?? "").trim();
  if (t === "") return null;
  const m = /^(\d+)h(\d{1,2})$/.exec(t);
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  return /^\d+$/.test(t) ? Number(t) : null;
}
const normSiret = (s) => String(s ?? "").replace(/\D/g, "");
const PIECE_RX = /\b[A-Z]{3,6}-[A-Z]{3}-\d{3}\b/g;

/** Days since 2000-01-01 for an ISO date (the reader converts back). */
const dayNum = (iso) => Math.round((Date.parse(iso.slice(0, 10) + "T00:00:00Z") - Date.UTC(2000, 0, 1)) / 86400000);

/** Columnar table: text columns listed in `dictCols` are stored as indexes into `dict`. */
function encode(cols, dictCols, objs, dayCols = []) {
  const dict = [];
  const index = new Map();
  const di = (v) => {
    if (v === null || v === undefined) return null;
    let i = index.get(v);
    if (i === undefined) {
      i = dict.length;
      dict.push(v);
      index.set(v, i);
    }
    return i;
  };
  // Trailing nulls are dropped: the reader treats a missing cell as null.
  const rows = objs.map((o) => {
    const r = cols.map((c) => {
      const v = o[c] ?? null;
      if (dayCols.includes(c)) return v === null ? null : dayNum(v);
      return dictCols.includes(c) ? di(v) : v;
    });
    while (r.length > 0 && r[r.length - 1] === null) r.pop();
    return r;
  });
  return { cols, dictCols, dayCols, dict, rows };
}
const write = (name, data) => {
  const s = JSON.stringify(data);
  writeFileSync(OUT + name, s);
  return s.length;
};

// ---------- staff ----------
const salaries = csv("rh/salaries.csv");
const technicians = salaries
  .filter((s) => s.service === "Technique" || s.service === "Installation")
  .map((s) => ({
    matricule: s.matricule,
    prenom: s.prenom,
    nom: s.nom,
    initiales: s.initiales,
    poste: s.poste,
    site: s.site,
    niveau: nz(s.niveau_technique),
    dateEntree: isoDate(s.date_entree),
    dateSortie: isoDate(s.date_sortie),
    actif: !nz(s.date_sortie),
  }));

// Lyon initials -> matricule only when exactly one Lyon technician fits at that date.
function resolveLyon(initials, date) {
  const cands = technicians.filter(
    (t) =>
      t.initiales === initials &&
      t.site === LYON &&
      (!date || ((!t.dateEntree || t.dateEntree <= date) && (!t.dateSortie || t.dateSortie >= date))),
  );
  return cands.map((t) => t.matricule);
}

// ---------- visits ----------
const usedBy = new Map();
for (const p of csv("interventions/pieces_utilisees.csv")) {
  const a = usedBy.get(p.intervention_id) ?? [];
  a.push(`${p.ref_piece}:${p.quantite}:${p.origine}`);
  usedBy.set(p.intervention_id, a);
}
const cited = (text) => [...new Set(String(text ?? "").match(PIECE_RX) ?? [])].join(" ") || null;

const visits = [];
const seen = new Set();
let parisDupes = 0;
for (const r of csv("interventions/interventions_idf.csv")) {
  if (seen.has(r.intervention_id)) {
    parisDupes++;
    continue;
  }
  seen.add(r.intervention_id);
  visits.push({
    id: r.intervention_id,
    site: PARIS,
    clientId: nz(r.client_ref),
    machineId: nz(r.equipement_id),
    machineTexte: null,
    type: nz(r.type),
    priorite: nz(r.priorite),
    canal: nz(r.canal),
    dateDemande: isoDateTime(r.date_demande),
    date: isoDate(r.debut_intervention),
    symptome: nz(r.symptome_client),
    technicien: nz(r.technicien),
    initiales: null,
    candidats: null,
    dureeMin: num(r.duree_sur_site_min),
    trajetMin: num(r.trajet_min),
    statut: nz(r.statut),
    resultat: nz(r.resultat),
    codePanne: nz(r.code_panne),
    compteRendu: nz(r.compte_rendu),
    rapport: nz(r.rapport),
    contratId: nz(r.contrat_id),
    origine: nz(r.intervention_origine),
    piecesCitees: cited(r.compte_rendu),
    pieces: (usedBy.get(r.intervention_id) ?? []).join("|") || null,
  });
}
const parisCount = visits.length;

const LY_TYPE = { DEP: "depannage", RETOUR: "revisite", "CTRL FLUIDE": "controle_etancheite", PREV: "preventive", INSTAL: "installation", VISITE: "visite_devis" };
const LY_RES = { resolu: "resolu", "piece a commander": "piece_a_commander", "non resolu": "non_resolu", "devis a faire": "devis_a_faire" };
const LY_STATUT = { TERMINEE: "terminee", "CLIENT ABSENT": "client_absent", ANNULEE: "annulee" };
let lyonCount = 0;
let lyonResolved = 0;
let lyonAmbiguous = 0;
let lyonUnknown = 0;
let lyonNoMachineId = 0;
for (const r of csv("interventions/interventions_lyon.csv", ";")) {
  lyonCount++;
  const id = r["N° bon"];
  const date = isoDate(r["Date interv"]);
  const mat = r["Matériel"].trim();
  const isId = /^EQ-\d+$/.test(mat);
  if (!isId) lyonNoMachineId++;
  const ini = nz(r["Tech"]);
  let technicien = null;
  let initiales = null;
  let candidats = null;
  if (ini) {
    const c = resolveLyon(ini, date ?? isoDate(r["Date demande"]));
    if (c.length === 1) {
      technicien = c[0];
      lyonResolved++;
    } else {
      initiales = ini;
      if (c.length > 1) {
        candidats = c.join(" ");
        lyonAmbiguous++;
      } else lyonUnknown++;
    }
  }
  const obs = nz(r["Observations"]);
  visits.push({
    id,
    site: LYON,
    clientId: nz(r["Code client"]),
    machineId: isId ? mat : null,
    machineTexte: isId ? null : nz(mat),
    type: LY_TYPE[r["Type"]] ?? nz(r["Type"]),
    priorite: nz(r["Prio"]),
    canal: nz(r["Canal"]),
    dateDemande: isoDateTime(r["Date demande"]),
    date,
    symptome: nz(r["Panne signalée"]),
    technicien,
    initiales,
    candidats,
    dureeMin: lyonMinutes(r["Durée"]),
    trajetMin: null,
    statut: LY_STATUT[r["Etat"]] ?? nz(r["Etat"]),
    resultat: LY_RES[r["Résultat"]] ?? nz(r["Résultat"]),
    codePanne: null,
    compteRendu: obs,
    rapport: null,
    contratId: null,
    origine: null,
    piecesCitees: cited(obs),
    pieces: (usedBy.get(id) ?? []).join("|") || null,
  });
}
visits.sort((a, b) => (a.date ?? a.dateDemande ?? "").localeCompare(b.date ?? b.dateDemande ?? "") || a.id.localeCompare(b.id));
// Most common columns first, rare ones last (trailing nulls are trimmed).
const visitCols = ["id", "site", "clientId", "type", "statut", "date", "dateDemande", "technicien", "symptome", "compteRendu", "resultat", "priorite", "canal", "dureeMin", "machineId", "rapport", "trajetMin", "codePanne", "pieces", "piecesCitees", "contratId", "origine", "machineTexte", "initiales", "candidats"];
const visitDict = ["site", "clientId", "machineId", "machineTexte", "type", "priorite", "canal", "symptome", "technicien", "initiales", "candidats", "statut", "resultat", "codePanne", "compteRendu", "rapport", "contratId", "origine", "piecesCitees", "pieces"];

// ---------- clients ----------
const activeContract = new Set(
  csv("contrats/contrats_maintenance.csv")
    .filter((c) => c.statut === "actif")
    .map((c) => c.client_ref),
);
const clients = [];
for (const c of csv("crm/clients_idf_sellsy.csv")) {
  clients.push({
    id: c.id_client,
    nom: c.raison_sociale,
    enseigne: nz(c.enseigne_groupe),
    segment: nz(c.segment),
    adresse: nz(c.adresse),
    cp: nz(c.code_postal),
    ville: nz(c.ville),
    siret: normSiret(c.siret) || null,
    site: PARIS,
    actif: c.statut === "actif",
    sousContrat: activeContract.has(c.id_client),
  });
}
for (const c of csv("crm/clients_lyon_ebp.csv", ";")) {
  clients.push({
    id: c["Code"],
    nom: c["Nom"],
    enseigne: null,
    segment: nz(c["Catégorie"]),
    adresse: nz(c["Adresse 1"]),
    cp: nz(c["CP"]),
    ville: nz(c["Ville"]),
    siret: normSiret(c["Siret"]) || null,
    site: LYON,
    actif: c["Actif"] === "Oui",
    sousContrat: activeContract.has(c["Code"]),
  });
}
const bySiret = new Map();
for (const c of clients) if (c.siret) bySiret.set(c.siret, [...(bySiret.get(c.siret) ?? []), c.id]);
for (const c of clients) {
  const o = c.siret ? bySiret.get(c.siret).filter((i) => i !== c.id) : [];
  c.memeSiret = o.length ? o.join(" ") : null;
}

// ---------- machines ----------
const machines = csv("parc/parc_equipements.csv").map((m) => ({
  id: m.equipement_id,
  clientId: m.client_ref,
  site: m.agence,
  type: nz(m.type),
  marque: nz(m.marque),
  modele: nz(m.modele),
  miseEnService: isoDate(m.date_mise_en_service),
  venduParBrevane: m.vendu_par_brevane === "oui",
  fluide: nz(m.fluide),
  chargeKg: num(m.charge_kg),
  contratId: nz(m.contrat_id),
  dernierControle: isoDate(m.dernier_controle_etancheite),
  localisation: nz(m.localisation),
}));

// ---------- parts, stock ----------
const catalogue = csv("stock/catalogue_pieces.csv").map((p) => ({
  ref: p.ref,
  libelle: p.libelle,
  famille: p.famille,
  marque: p.marque,
  prixAchatHt: num(p.prix_achat_ht),
  prixVenteHt: num(p.prix_vente_ht),
}));
const magasins = csv("stock/stock_magasins.csv").map((s) => ({
  ref: s.ref,
  gennevilliers: num(s.stock_gennevilliers) ?? 0,
  venissieux: num(s.stock_venissieux) ?? 0,
  seuil: num(s.seuil_reappro),
}));
const camions = csv("stock/stock_vehicules.csv").map((s) => ({
  matricule: s.technicien,
  ref: s.ref,
  quantite: num(s.quantite) ?? 0,
  cible: num(s.quantite_cible_kit),
}));

// ---------- presence ----------
// One character per day from "debut": T work, C leave, M sick, F training, "-" no row.
// Lower case (t, c, m, f) means on call (astreinte).
const CODE = { travail: "T", conge: "C", maladie: "M", formation: "F" };
const perTech = {};
let presenceRows = 0;
for (const r of csv("rh/planning_techniciens.csv")) {
  presenceRows++;
  const ch = CODE[r.statut] ?? "?";
  (perTech[r.matricule] ??= new Map()).set(r.date, r.astreinte === "oui" ? ch.toLowerCase() : ch);
}
const presence = {};
for (const [mat, days] of Object.entries(perTech)) {
  const dates = [...days.keys()].sort();
  const first = dayNum(dates[0]);
  const last = dayNum(dates[dates.length - 1]);
  let codes = "";
  for (let d = first; d <= last; d++) codes += days.get(new Date(Date.UTC(2000, 0, 1) + d * 86400000).toISOString().slice(0, 10)) ?? "-";
  presence[mat] = { debut: dates[0], codes };
}

// ---------- planned visits ----------
const planning = csv("interventions/interventions_planifiees.csv").map((p) => ({
  id: p.planif_id,
  date: p.date_prevue,
  creneau: p.creneau_prevu,
  site: p.agence,
  clientId: p.client_ref,
  clientNom: p.client_nom,
  machineId: nz(p.equipement_id),
  type: p.type,
  priorite: nz(p.priorite),
  technicien: nz(p.technicien),
  statut: p.statut,
  pieceAttendue: nz(p.piece_attendue),
  origine: nz(p.intervention_origine),
  notes: nz(p.notes_dispatch),
}));

// ---------- contracts, invoices, calls: what GET /api/pertes counts ----------
const contracts = csv("contrats/contrats_maintenance.csv").map((c) => ({
  id: c.contrat_id,
  clientId: c.client_ref,
  formule: c.formule,
  debut: isoDate(c.date_debut),
  reconduction: c.reconduction,
  prixAnnuelHt: num(c.prix_annuel_ht),
  nbMachines: num(c.nb_equipements),
  fin: isoDate(c.date_fin),
  statut: c.statut,
  dernierRenouvellement: isoDate(c.dernier_renouvellement),
}));

// An invoice of a visit is two numbers, the end of the visit id and the amount in cents, under the start of the id.
const byPrefix = new Map();
const withoutVisit = []; // Lyon: the number of the bon is missing on some invoices.
const contractInvoices = [];
let invoiceCount = 0;
const cents = (s) => Math.round(num(s) * 100);
function keepInvoice(visitId, amount) {
  const [, prefix, digits] = /^(.*?)(\d+)$/.exec(visitId);
  const key = `${prefix} ${digits.length}`;
  if (!byPrefix.has(key)) byPrefix.set(key, { prefixe: prefix, chiffres: digits.length, lignes: [] });
  byPrefix.get(key).lignes.push(Number(digits), amount);
}
for (const f of csv("finance/factures_idf_sage.csv")) {
  if (f.nature === "intervention") keepInvoice(f.intervention_id, cents(f.montant_ht));
  else if (f.nature === "contrat") contractInvoices.push([f.client_ref, dayNum(isoDate(f.date_facture))]);
  else continue;
  invoiceCount++;
}
for (const f of csv("finance/factures_lyon_ebp.csv", ";")) {
  const visitId = nz(f["Réf. bon"]);
  const day = dayNum(isoDate(f["Date"]));
  if (f["Nature"] === "INTERVENTION" && visitId) keepInvoice(visitId, cents(f["Total HT"]));
  else if (f["Nature"] === "INTERVENTION") withoutVisit.push([f["Code client"], day, cents(f["Total HT"])]);
  else if (f["Nature"] === "CONTRAT") contractInvoices.push([f["Code client"], day]);
  else continue;
  invoiceCount++;
}

// Days of the calls of the clients whose contract ended. No phone number, no note.
const callDays = Object.fromEntries(contracts.filter((c) => c.statut === "échu non renouvelé").map((c) => [c.clientId, []]));
let callCount = 0;
for (const a of csv("telephonie/appels_aircall.csv")) {
  if (!callDays[a.client_ref]) continue;
  callDays[a.client_ref].push(dayNum(isoDate(a.date_heure)));
  callCount++;
}

// ---------- write ----------
const sizes = {
  "contrats.json": write("contrats.json", encode(["id", "clientId", "formule", "debut", "reconduction", "prixAnnuelHt", "nbMachines", "statut", "dernierRenouvellement", "fin"], ["formule", "reconduction", "statut"], contracts, ["debut", "dernierRenouvellement", "fin"])),
  "factures.json": write("factures.json", { visites: [...byPrefix.values()], sansBon: withoutVisit, contrats: contractInvoices }),
  "appels-contrats-echus.json": write("appels-contrats-echus.json", callDays),
  "clients.json": write("clients.json", encode(["id", "nom", "enseigne", "segment", "adresse", "cp", "ville", "siret", "site", "actif", "sousContrat", "memeSiret"], ["enseigne", "segment", "ville", "site", "memeSiret"], clients)),
  "machines.json": write("machines.json", encode(["id", "clientId", "site", "type", "marque", "modele", "miseEnService", "venduParBrevane", "fluide", "chargeKg", "contratId", "dernierControle", "localisation"], ["site", "type", "marque", "modele", "fluide", "localisation"], machines, ["miseEnService", "dernierControle"])),
  "visites.json": write("visites.json", encode(visitCols, visitDict, visits, ["date", "dateDemande"])),
  "catalogue.json": write("catalogue.json", catalogue),
  "stock-magasins.json": write("stock-magasins.json", magasins),
  "stock-camions.json": write("stock-camions.json", camions),
  "techniciens.json": write("techniciens.json", technicians),
  "presence.json": write("presence.json", presence),
  "planning.json": write("planning.json", planning),
};
const meta = {
  visitesParis: parisCount,
  visitesLyon: lyonCount,
  doublonsParisRetires: parisDupes,
  lyonSansIdMachine: lyonNoMachineId,
  lyonTechResolus: lyonResolved,
  lyonTechAmbigus: lyonAmbiguous,
  lyonTechInconnus: lyonUnknown,
  clients: clients.length,
  machines: machines.length,
  pieces: catalogue.length,
  stockCamions: camions.length,
  techniciens: technicians.length,
  lignesPresence: presenceRows,
  planifiees: planning.length,
  contrats: contracts.length,
  factures: invoiceCount,
  appelsContratsEchus: callCount,
};
sizes["meta.json"] = write("meta.json", meta);
console.log(meta);
let total = 0;
for (const [k, v] of Object.entries(sizes)) {
  total += v;
  console.log(k.padEnd(22), (v / 1e6).toFixed(2), "Mo");
}
console.log("total".padEnd(22), (total / 1e6).toFixed(2), "Mo");
