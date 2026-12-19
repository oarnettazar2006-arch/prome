// Run from frontend/: node --test lib/engine/report/commande.test.mjs
// « Come back later » goes with « a part to order »: it is not a contradiction. A real doubt keeps its question.
import test from "node:test";
import assert from "node:assert/strict";
import { getMachine } from "../../data/index.ts";
import { buildReport } from "./index.ts";

const PUMP_TWICE = "EQ-242112";
const VALVE_ONCE = "EQ-188199";
const OVEN_NEW = "EQ-129916";

const read = (machineId, text) => buildReport({ text, machine: getMachine(machineId), model: null }).compteRendu;
const ASK_ORDER = ["Quelle pièce faut-il commander ?"];

test("D1. « Pièce à commander, je repasse » : to order, and the question is the part", () => {
  const r = read(VALVE_ONCE, "Pièce à commander, je repasse. Une heure.");
  assert.equal(r.resultat, "piece_a_commander");
  assert.equal(r.piece, null);
  assert.equal(r.dureeMin, 60);
  assert.deepEqual(r.questionsAPoser, ASK_ORDER);
});

test("D2. « Faut commander une pompe de vidange, la vieille est grillée »", () => {
  const r = read(PUMP_TWICE, "Faut commander une pompe de vidange, la vieille est grillée. Quarante minutes.");
  assert.equal(r.resultat, "piece_a_commander");
  assert.equal(r.piece.libelle, "Pompe de vidange");
  assert.equal(r.dureeMin, 40);
  assert.equal(r.cause, "la vieille est grillée");
});

test("D3. « il faudra commander »", () => {
  const r = read(OVEN_NEW, "Il faudra commander le compresseur, vingt minutes.");
  assert.equal(r.resultat, "piece_a_commander");
  assert.equal(r.piece.libelle, "Compresseur hermétique");
});

test("D4. « je repasse avec la pièce »", () => {
  const r = read(VALVE_ONCE, "L'électrovanne est morte, je repasse avec la pièce. Trente minutes.");
  assert.equal(r.resultat, "piece_a_commander");
  assert.equal(r.piece.libelle, "Électrovanne d'arrivée d'eau");
  assert.equal(r.dureeMin, 30);
});

test("D5. « je reviens quand elle arrive »", () => {
  const r = read(VALVE_ONCE, "Il me faut un joint de porte, je reviens quand il arrive. Quinze minutes.");
  assert.equal(r.resultat, "piece_a_commander");
  assert.match(r.piece.libelle, /^Joint de porte/);
});

test("D6. « à commander » alone", () => {
  const r = read(VALVE_ONCE, "À commander. Une heure dix.");
  assert.equal(r.resultat, "piece_a_commander");
  assert.equal(r.dureeMin, 70);
  assert.deepEqual(r.questionsAPoser, ASK_ORDER);
});

test("D7. a real doubt keeps its question: « réglé mais il faut commander un joint »", () => {
  const r = read(VALVE_ONCE, "C'est réglé mais il faut commander un joint de porte. Vingt minutes.");
  assert.equal(r.resultat, null);
  assert.deepEqual(r.questionsAPoser, ["Est-ce réglé, ou faut-il revenir ?"]);
});

test("D8. coming back without any part stays « not solved »", () => {
  const r = read(PUMP_TWICE, "Pas fini, je repasse demain. Une heure.");
  assert.equal(r.resultat, "non_resolu");
  const s = read(PUMP_TWICE, "Il faudra revenir. Une heure.");
  assert.equal(s.resultat, "non_resolu");
});

test("D9. a quote and a return: the quote wins", () => {
  const r = read(OVEN_NEW, "Appareil trop vieux, devis à faire, je repasse avec le devis. Une heure.");
  assert.equal(r.resultat, "devis_a_faire");
});

test("D10. not found, and a part to order: two different answers, so no choice", () => {
  const r = read(PUMP_TWICE, "Pas trouvé la cause, faut commander une sonde peut-être. Une heure.");
  assert.equal(r.resultat, null);
  assert.deepEqual(r.questionsAPoser, ["Est-ce réglé, ou faut-il revenir ?"]);
});
