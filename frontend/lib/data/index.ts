// Reads the prepared Brévane dataset (lib/data/generated, built by prepare.mjs).
// Server side only: it reads files with `fs`. Never import it from a client component.
// Everything is read once, then kept in memory.
import { shared } from "../shared.ts";
import { readJson, rowsOf } from "./sources.ts";
import type {
  CamionStock,
  Client,
  ClientCandidat,
  Contract,
  Invoices,
  Machine,
  MagasinStock,
  Part,
  PartLocations,
  PlannedVisit,
  Presence,
  PresenceStatut,
  Site,
  Technician,
  VanStockLine,
  Visit,
} from "./types";

export type * from "./types";

// ---------- loading ----------

interface RawTable {
  cols: string[];
  dictCols: string[];
  dayCols: string[];
  dict: string[];
  rows: (string | number | boolean | null)[][];
}

const DAY0 = Date.UTC(2000, 0, 1);
const dayIso = (n: number): string => new Date(DAY0 + n * 86400000).toISOString().slice(0, 10);

/** Expands a columnar table to one plain object per row. */
function decode(raw: RawTable): Record<string, unknown>[] {
  const dictCols = new Set(raw.dictCols);
  const dayCols = new Set(raw.dayCols ?? []);
  const isoCache = new Map<number, string>();
  return raw.rows.map((row) => {
    const o: Record<string, unknown> = {};
    for (let i = 0; i < raw.cols.length; i++) {
      const c = raw.cols[i];
      const v = row[i] ?? null;
      if (v === null) o[c] = null;
      else if (dictCols.has(c)) o[c] = raw.dict[v as number];
      else if (dayCols.has(c)) {
        let s = isoCache.get(v as number);
        if (s === undefined) {
          s = dayIso(v as number);
          isoCache.set(v as number, s);
        }
        o[c] = s;
      } else o[c] = v;
    }
    return o;
  });
}

const words = (s: unknown): string[] => (typeof s === "string" && s !== "" ? s.split(" ") : []);

interface Db {
  clients: Client[];
  clientById: Map<string, Client>;
  clientIndex: { client: Client; tokens: string[]; whole: string; ville: string; cp: string }[];
  machines: Machine[];
  machineById: Map<string, Machine>;
  machinesByClient: Map<string, Machine[]>;
  visits: Visit[];
  visitsByMachine: Map<string, Visit[]>;
  visitsByClient: Map<string, Visit[]>;
  parts: Map<string, Part>;
  stores: Map<string, { gennevilliers: number; venissieux: number; seuil: number | null }>;
  technicians: Technician[];
  technicianById: Map<string, Technician>;
  presence: Record<string, { debut: string; codes: string }>;
}

const kept = shared("data", () => ({ db: null as Db | null }));

function push<K, V>(m: Map<K, V[]>, k: K, v: V): void {
  const a = m.get(k);
  if (a) a.push(v);
  else m.set(k, [v]);
}

function load(): Db {
  if (kept.db) return kept.db;

  const clients = decode(readJson<RawTable>("clients.json")).map((o) => ({
    ...o,
    memeSiret: words(o.memeSiret),
  })) as unknown as Client[];
  const clientById = new Map(clients.map((c) => [c.id, c]));
  const clientIndex = clients.map((client) => {
    const whole = norm(client.nom);
    return {
      client,
      whole,
      tokens: meaningful(whole.split(" ")),
      ville: norm(client.ville ?? ""),
      cp: client.cp ?? "",
    };
  });

  const machines = decode(readJson<RawTable>("machines.json")) as unknown as Machine[];
  const machineById = new Map(machines.map((m) => [m.id, m]));
  const machinesByClient = new Map<string, Machine[]>();
  for (const m of machines) push(machinesByClient, m.clientId, m);

  const visits = decode(readJson<RawTable>("visites.json")).map((o) => ({
    ...o,
    candidats: words(o.candidats),
    piecesCitees: words(o.piecesCitees),
    pieces:
      typeof o.pieces === "string"
        ? o.pieces.split("|").map((p) => {
            const [ref, q, origine] = p.split(":");
            return { ref, quantite: Number(q), origine };
          })
        : [],
  })) as unknown as Visit[];
  const visitsByMachine = new Map<string, Visit[]>();
  const visitsByClient = new Map<string, Visit[]>();
  for (const v of visits) {
    if (v.machineId) push(visitsByMachine, v.machineId, v);
    if (v.clientId) push(visitsByClient, v.clientId, v);
  }

  const parts = new Map(readJson<Part[]>("catalogue.json").map((p) => [p.ref, p]));
  const stores = new Map(
    readJson<{ ref: string; gennevilliers: number; venissieux: number; seuil: number | null }[]>(
      "stock-magasins.json",
    ).map((s) => [s.ref, s]),
  );
  const technicians = readJson<Technician[]>("techniciens.json");

  const db: Db = {
    clients,
    clientById,
    clientIndex,
    machines,
    machineById,
    machinesByClient,
    visits,
    visitsByMachine,
    visitsByClient,
    parts,
    stores,
    technicians,
    technicianById: new Map(technicians.map((t) => [t.matricule, t])),
    presence: readJson("presence.json"),
  };
  return (kept.db = db);
}

interface Billing {
  contracts: Contract[];
  contractByClient: Map<string, Contract>;
  invoices: Invoices | null;
  callDays: Map<string, string[]> | null;
}
const billing = shared("billing", () => ({ db: null as Billing | null }));

/** Contracts first: a call reads them. The invoices are read only when the losses are counted. */
function loadBilling(): Billing {
  if (billing.db) return billing.db;
  const contracts = decode(readJson<RawTable>("contrats.json")) as unknown as Contract[];
  return (billing.db = { contracts, contractByClient: new Map(contracts.map((c) => [c.clientId, c])), invoices: null, callDays: null });
}

/** The van lines by part, sorted again only when the source hands over new rows. */
const vans = { rows: null as VanStockLine[] | null, byRef: new Map<string, VanStockLine[]>() };
function vansByRef(): Map<string, VanStockLine[]> {
  const rows = rowsOf("vanStock");
  if (rows !== vans.rows) {
    vans.rows = rows;
    vans.byRef = new Map();
    for (const line of rows) push(vans.byRef, line.ref, line);
  }
  return vans.byRef;
}

// ---------- text matching ----------

const STOP = new Set(["le", "la", "les", "l", "du", "de", "des", "d", "et", "au", "aux", "un", "une", "chez"]);

/** Lower case, no accents, letters and digits only, single spaces. */
export function norm(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function meaningful(tokens: string[]): string[] {
  const t = tokens.filter((x) => x !== "" && !STOP.has(x));
  return t.length > 0 ? t : tokens.filter((x) => x !== "");
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

/** Similarity of two words, 0 to 1. A small typo still scores high. */
function wordSim(a: string, b: string): number {
  if (a === b) return 1;
  if (a.length >= 3 && b.length >= 3 && (a.startsWith(b) || b.startsWith(a))) return 0.9;
  const s = 1 - levenshtein(a, b) / Math.max(a.length, b.length);
  return s >= 0.6 ? s : 0;
}

function avgBest(from: string[], among: string[]): number {
  if (from.length === 0) return 0;
  let sum = 0;
  for (const f of from) {
    let best = 0;
    for (const a of among) {
      const s = wordSim(f, a);
      if (s > best) best = s;
      if (best === 1) break;
    }
    sum += best;
  }
  return sum / from.length;
}

/**
 * Candidate clients for a name heard on the phone (and an optional city).
 * Several candidates come back with a score from 0 to 1, best first.
 * Nothing is ever chosen for the caller: below 0.45 a client is not listed.
 */
export function findClients(nom: string, ville?: string, limit = 5): ClientCandidat[] {
  const { clientIndex } = load();
  const q = norm(nom);
  if (q === "") return [];
  const qTokens = meaningful(q.split(" "));
  const qVille = ville ? norm(ville) : "";
  const out: ClientCandidat[] = [];
  for (const e of clientIndex) {
    const coverage = avgBest(qTokens, e.tokens);
    if (coverage === 0) continue;
    const precision = avgBest(e.tokens, qTokens);
    const wholeSim = e.whole === q ? 1 : Math.max(0, 1 - levenshtein(q, e.whole) / Math.max(q.length, e.whole.length));
    let score = Math.max(0.75 * coverage + 0.25 * precision, wholeSim);
    if (qVille !== "") {
      const sameCity =
        e.ville !== "" && (e.ville.includes(qVille) || qVille.includes(e.ville) || e.cp === qVille);
      score = sameCity ? Math.min(1, score + 0.05) : score * 0.85;
    }
    if (score >= 0.45) out.push({ client: e.client, score: Math.round(score * 1000) / 1000 });
  }
  out.sort((a, b) => b.score - a.score || a.client.id.localeCompare(b.client.id));
  return out.slice(0, limit);
}

// ---------- lookups ----------

/** Every client file of both sites. Read only: do not modify. */
export function getClients(): Client[] {
  return load().clients;
}

export function getClient(id: string): Client | null {
  return load().clientById.get(id) ?? null;
}

export function getMachinesOfClient(clientId: string): Machine[] {
  return load().machinesByClient.get(clientId) ?? [];
}

export function getMachine(id: string): Machine | null {
  return load().machineById.get(id) ?? null;
}

/** Oldest first, most recent last. All types, finished or not. */
export function getVisitsOfMachine(machineId: string): Visit[] {
  return load().visitsByMachine.get(machineId) ?? [];
}

/** Oldest first. Includes Lyon bons that only have a free-text machine. */
export function getVisitsOfClient(clientId: string): Visit[] {
  return load().visitsByClient.get(clientId) ?? [];
}

export function getPart(ref: string): Part | null {
  return load().parts.get(ref) ?? null;
}

/** The whole catalogue. Read only: do not modify. */
export function getParts(): Part[] {
  return [...load().parts.values()];
}

const STORE_SITES: Site[] = ["Gennevilliers", "Vénissieux"];

/** Stock of one part: both stores (0 when empty) and every van holding at least one unit. */
export function getPartLocations(ref: string): PartLocations {
  const d = load();
  const s = d.stores.get(ref);
  const magasins: MagasinStock[] = STORE_SITES.map((site) => ({
    site,
    quantite: (site === "Gennevilliers" ? s?.gennevilliers : s?.venissieux) ?? 0,
    seuilReappro: s?.seuil ?? null,
  }));
  const camions: CamionStock[] = (vansByRef().get(ref) ?? [])
    .filter((v) => v.quantite > 0)
    .map((v) => {
      const t = d.technicianById.get(v.matricule);
      return {
        matricule: v.matricule,
        prenom: t?.prenom ?? null,
        site: t?.site ?? null,
        quantite: v.quantite,
        cible: v.cible,
      };
    });
  return { ref, magasins, camions };
}

/** Every visit of both sites, without duplicates. Read only: do not modify. */
export function getAllVisits(): Visit[] {
  return load().visits;
}

/**
 * Raw lines of stock_vehicules.csv. A van and part pair can have two lines
 * (the second with a target of 0): callers must take the largest target.
 */
export function getVanStockLines(): VanStockLine[] {
  return [...vansByRef().values()].flatMap((lines) => lines.map((line) => ({ ...line })));
}

export function getTechnicians(): Technician[] {
  return load().technicians;
}

const STATUT: Record<string, PresenceStatut> = { t: "travail", c: "conge", m: "maladie", f: "formation" };

/** Presence of a technician on a day ("YYYY-MM-DD"), or null when the roster has no row. */
export function getPresence(matricule: string, date: string): Presence | null {
  const p = load().presence[matricule];
  if (!p) return null;
  const idx = Math.round((Date.parse(date + "T00:00:00Z") - Date.parse(p.debut + "T00:00:00Z")) / 86400000);
  const ch = p.codes[idx];
  if (ch === undefined || ch === "-") return null;
  const statut = STATUT[ch.toLowerCase()];
  return statut ? { statut, astreinte: ch === ch.toLowerCase() } : null;
}

/** True when the roster says "travail" that day. Unknown day or person: false. */
export function isWorking(matricule: string, date: string): boolean {
  return getPresence(matricule, date)?.statut === "travail";
}

/** Visits planned from 2026-12-01 to 2026-12-05, optionally for one day. */
export function getPlannedVisits(date?: string): PlannedVisit[] {
  const all = rowsOf("planning");
  return date ? all.filter((p) => p.date === date) : all;
}

// ---------- contracts, invoices, calls ----------

/** Every maintenance contract, whatever its state. Read only: do not modify. */
export function getContracts(): Contract[] {
  return loadBilling().contracts;
}

/** The contract of a client, running or ended. A client has one at most. */
export function getContractOfClient(clientId: string): Contract | null {
  return loadBilling().contractByClient.get(clientId) ?? null;
}

interface RawInvoices {
  visites: { prefixe: string; chiffres: number; lignes: number[] }[];
  sansBon: [string, number, number][];
  contrats: [string, number][];
}

export function getInvoices(): Invoices {
  const db = loadBilling();
  if (db.invoices) return db.invoices;
  const raw = readJson<RawInvoices>("factures.json");
  const byVisit = new Map<string, number>();
  for (const { prefixe, chiffres, lignes } of raw.visites)
    for (let i = 0; i < lignes.length; i += 2) byVisit.set(prefixe + String(lignes[i]).padStart(chiffres, "0"), lignes[i + 1] / 100);
  return (db.invoices = {
    byVisit,
    withoutVisit: raw.sansBon.map(([clientId, day, cents]) => ({ clientId, date: dayIso(day), montantHt: cents / 100 })),
    contracts: raw.contrats.map(([clientId, day]) => ({ clientId, date: dayIso(day) })),
  });
}

/** Days of the calls of a client whose contract ended, oldest first. Empty for any other client: those are not read. */
export function getCallDays(clientId: string): string[] {
  const db = loadBilling();
  db.callDays ??= new Map(
    Object.entries(readJson<Record<string, number[]>>("appels-contrats-echus.json")).map(([id, days]) => [id, days.map(dayIso).sort()]),
  );
  return db.callDays.get(clientId) ?? [];
}

/** How many rows of each source are in memory now. */
export function countRows() {
  const d = load();
  const { contracts } = loadBilling();
  const invoices = getInvoices();
  return {
    visits: d.visits.length,
    clients: d.clients.length,
    contracts: contracts.length,
    invoices: invoices.byVisit.size + invoices.withoutVisit.length + invoices.contracts.length,
    calls: contracts.reduce((sum, c) => sum + getCallDays(c.clientId).length, 0),
    machines: d.machines.length,
    parts: d.parts.size,
    stores: d.stores.size,
    vanStock: rowsOf("vanStock").length,
    planning: rowsOf("planning").length,
    technicians: d.technicians.length,
    presence: Object.values(d.presence).reduce((sum, { codes }) => sum + codes.replaceAll("-", "").length, 0),
  };
}
