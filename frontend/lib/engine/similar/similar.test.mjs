// Run: npm --prefix frontend run test:engine
import test from "node:test";
import assert from "node:assert/strict";
import { getAllVisits, getMachine, getPart } from "../../data/index.ts";
import { answer } from "../http.ts";
import { answerProposal, checkRequest, proposer } from "../propositions.ts";
import { rienFait } from "../recurrence.ts";
import { SHOWN, byWords, countReadable, fromMac } from "./index.ts";

const DAY = "2026-12-01";
const FICHE = {
  client: { id: "CLI-21741", nom: "x", ville: null, sousContrat: false },
  machine: { id: "EQ-242112", type: null, marque: null },
  symptome: "ne fait plus de glace",
};
const Q = { symptom: FICHE.symptome, type: "Machine à glaçons", marque: "Frigonord", before: DAY };
const request = (o = {}) => checkRequest({ fiche: FICHE, date: DAY, creneau: "10:00-12:00", ...o });
const noMac = async () => null;
const visits = new Map(getAllVisits().map((v) => [v.id, v]));
const returns = new Map(getAllVisits().filter((v) => v.type === "revisite" && v.origine && v.resultat === "resolu").map((v) => [v.origine, v]));
/** What the Mac could answer: real visits of this machine type and brand, with a distance for each. */
const settled = getAllVisits().filter((v) => {
  const m = v.machineId ? getMachine(v.machineId) : null;
  return m?.type === Q.type && m.marque === Q.marque && v.type === "depannage" && v.statut === "terminee" && v.resultat === "resolu" && v.pieces.length > 0;
});

function assertFacts(list, before) {
  assert.ok(list.length <= SHOWN);
  for (const p of list) {
    const v = visits.get(p.visite);
    assert.ok(v, p.visite);
    assert.ok(v.date < before && v.date === p.date);
    assert.equal(v.symptome, p.motsDuClient);
    assert.equal(v.machineId, p.machine.id);
    assert.ok(!rienFait(v));
    assert.ok(getPart(p.piece.ref) && p.piece.libelle);
    // The part was really fitted before the day: on this visit, or on the return visit that names it.
    const by = v.resultat === "resolu" ? v : returns.get(v.id);
    assert.ok(by && by.resultat === "resolu", p.visite);
    assert.equal(by.date, p.piece.poseeLe);
    assert.ok(by.date < before && by.date >= v.date);
    assert.ok([...by.pieces.map((x) => x.ref), ...by.piecesCitees].includes(p.piece.ref));
  }
  // A fact, not a score: no distance, no rate, no name.
  assert.doesNotMatch(JSON.stringify(list), /distance|score|technicien|E\d{3}\b/);
}

test("by words: real visits only, before the day, the closest words first", () => {
  const list = byWords(Q);
  assert.equal(list.length, SHOWN);
  assertFacts(list, DAY);
  for (const p of list) assert.match(p.motsDuClient.toLowerCase(), /glace/);
  for (const before of ["2025-03-01", "2025-12-01", "2026-06-15"]) assertFacts(byWords({ ...Q, before }), before);
  assert.deepEqual(byWords({ ...Q, before: "2024-12-01" }), []);
});

test("a part ordered on the first visit is known only from the day it was fitted", () => {
  const ordered = getAllVisits().find((v) => {
    const r = returns.get(v.id);
    return v.type === "depannage" && v.resultat === "piece_a_commander" && r && r.date > v.date && r.pieces.length > 0 && getMachine(v.machineId)?.marque;
  });
  const { type, marque } = getMachine(ordered.machineId);
  const fitted = returns.get(ordered.id).date;
  const ask = (before) => fromMac({ symptom: "x", type, marque, before }, [{ id: ordered.id, distance: 0.1 }]);
  assert.deepEqual(ask(fitted), []);
  const nextDay = new Date(Date.parse(fitted) + 864e5).toISOString().slice(0, 10);
  assert.equal(ask(nextDay)[0].piece.poseeLe, fitted);
});

test("by words: nothing in common gives an empty list, never a random case", () => {
  for (const symptom of ["zzzz", "", "...", "le client chante une chanson"]) assert.deepEqual(byWords({ ...Q, symptom }), [], symptom);
  assert.deepEqual(byWords({ ...Q, type: "Type inconnu" }), []);
});

test("from the Mac: only numbers are trusted, everything else is read again here", () => {
  const before = "2026-06-01";
  const past = settled.filter((v) => v.date < before);
  const future = settled.filter((v) => v.date >= before);
  assert.ok(past.length > 5 && future.length > 0);
  // A case after the day, an unknown number and another machine type are dropped, however close they are.
  const other = getAllVisits().find((v) => v.machineId && getMachine(v.machineId)?.type === "Four mixte" && v.resultat === "resolu" && v.pieces.length > 0);
  const cases = [
    { id: future[0].id, distance: 0 },
    { id: "INT-IDF-0000-00000", distance: 0 },
    { id: other.id, distance: 0 },
    ...past.slice(0, 5).map((v, i) => ({ id: v.id, distance: 0.1 + i / 10 })),
  ];
  const list = fromMac({ ...Q, before }, cases);
  assertFacts(list, before);
  assert.deepEqual(list.map((p) => p.visite), past.slice(0, 3).map((v) => v.id));
  // The same distance: the most recent first.
  const tie = fromMac({ ...Q, before }, past.slice(0, 5).map((v) => ({ id: v.id, distance: 0.2 })));
  assert.deepEqual(tie.map((p) => p.date), [...tie.map((p) => p.date)].sort().reverse());
});

test("the route: same fields with and without the Mac, and the same three parts", async () => {
  const without = await answerProposal(request(), noMac);
  const asked = [];
  const withMac = await answerProposal(request(), async (q) => {
    asked.push(q);
    return settled.slice(0, 10).map((v, i) => ({ id: v.id, distance: i / 100 }));
  });
  assert.deepEqual(asked, [Q]);
  assert.equal(without.moteur, "cloud");
  assert.equal(withMac.moteur, "mac");
  assert.deepEqual(Object.keys(withMac).sort(), Object.keys(without).sort());
  assertFacts(without.pannesSemblables, DAY);
  assertFacts(withMac.pannesSemblables, DAY);
  assert.notDeepEqual(withMac.pannesSemblables, without.pannesSemblables);
  // Shown, not used: parts, technician and options do not move.
  for (const k of ["pieces", "technicien", "options", "recurrence", "leconsAppliquees"]) assert.deepEqual(withMac[k], without[k], k);
  assert.deepEqual(without.pieces, proposer(request()).pieces);
});

test("the Mac fails or finds nothing usable: the words answer", async () => {
  const words = (await answerProposal(request(), noMac)).pannesSemblables;
  for (const mac of [async () => { throw new Error("off"); }, async () => [], async () => [{ id: "x", distance: 0 }]]) {
    const r = await answerProposal(request(), mac);
    assert.equal(r.moteur, "cloud");
    assert.deepEqual(r.pannesSemblables, words);
  }
});

test("steps: real sources, rows and times, in order", async () => {
  const { etapes } = await answerProposal(request(), noMac);
  assert.deepEqual(etapes.map((e) => e.source), ["Pannes passées", "Stocks", "Visites", "Planning", "Pannes semblables"]);
  for (const e of etapes) {
    assert.ok(e.detail.length > 0 && Number.isInteger(e.lignes) && e.lignes > 0, e.source);
    assert.ok(e.dureeMs >= 0);
    assert.doesNotMatch(e.detail, /undefined|null|NaN|%/);
  }
  assert.equal(etapes[4].lignes, countReadable(Q));
  assert.match(etapes[4].detail, /par les mots/);
  // Unknown machine or no symptom: the fields are there, and empty.
  const unknown = await answerProposal(request({ fiche: { client: null, machine: null, symptome: "x" } }), noMac);
  assert.deepEqual([unknown.pannesSemblables, unknown.etapes], [[], []]);
  const silent = await answerProposal(request({ fiche: { ...FICHE, symptome: null } }), noMac);
  assert.deepEqual(silent.pannesSemblables, []);
  assert.equal(silent.pieces.length, 3);
});

test("rate limit: each route counts on its own, each address too", async () => {
  const post = (from, kind) =>
    answer(new Request("http://localhost/api", { method: "POST", body: "{}", headers: { "x-real-ip": from } }), { kind, perMinute: 3 }, () => ({ ok: true }));
  for (let i = 0; i < 3; i++) assert.equal((await post("10.0.0.1", "test-a")).status, 200);
  const refused = await post("10.0.0.1", "test-a");
  assert.equal(refused.status, 429);
  assert.equal((await refused.json()).error.code, "trop_de_demandes");
  assert.equal((await post("10.0.0.2", "test-a")).status, 200);
  assert.equal((await post("10.0.0.1", "test-b")).status, 200);
});
