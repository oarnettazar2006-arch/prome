// Run from frontend/: node --test lib/engine/report/duree.test.mjs
// A duration is never read across a full stop or a comma, nor from a number that counts something else.
// Two readings possible: no duration, and the question. A number is never guessed.
import test from "node:test";
import assert from "node:assert/strict";
import { getMachine } from "../../data/index.ts";
import { durationsSaid } from "./duration.ts";
import { buildReport } from "./index.ts";

const PUMP_TWICE = "EQ-242112";
const VALVE_ONCE = "EQ-188199";

const read = (machineId, text) => buildReport({ text, machine: getMachine(machineId), model: null }).compteRendu;
const ASK_TOTAL = ["Combien de temps au total sur place ?"];

test("E1. « faut que j'en commande un. Vingt minutes. » : 20, not 21, and a part to order", () => {
  const r = read(VALVE_ONCE, "Le joint est mort, faut que j'en commande un. Vingt minutes.");
  assert.equal(r.dureeMin, 20);
  assert.equal(r.resultat, "piece_a_commander");
  assert.match(r.piece.libelle, /^Joint de porte/);
});

test("E2. « j'en ai changé deux. Vingt minutes »", () => {
  assert.equal(read(VALVE_ONCE, "J'en ai changé deux. Vingt minutes.").dureeMin, 20);
  assert.equal(read(VALVE_ONCE, "J'en ai changé deux, vingt minutes.").dureeMin, 20);
});

test("E3. « un joint, dix minutes »", () => {
  assert.equal(read(VALVE_ONCE, "Un joint, dix minutes.").dureeMin, 10);
});

test("E4. « les trois brûleurs, une demi-heure »", () => {
  assert.equal(read(VALVE_ONCE, "Les trois brûleurs, une demi-heure.").dureeMin, 30);
});

test("E5. Whisper puts a comma or a full stop inside a real duration: « une heure, dix »", () => {
  assert.equal(read(VALVE_ONCE, "Électrovanne changée, une heure, dix.").dureeMin, 70);
  assert.equal(read(VALVE_ONCE, "Électrovanne changée, une heure. Dix.").dureeMin, 70);
  assert.equal(read(VALVE_ONCE, "Électrovanne changée, deux heures, trente.").dureeMin, 150);
  assert.equal(read(VALVE_ONCE, "Électrovanne changée, une heure, et demie.").dureeMin, 90);
});

test("E6. « une heure. Dix minutes. » has two readings: no duration, one question", () => {
  const r = read(VALVE_ONCE, "Électrovanne changée. Une heure. Dix minutes.");
  assert.equal(r.dureeMin, null);
  assert.deepEqual(r.questionsAPoser, ASK_TOTAL);
});

test("E7. a number inside a number word is still read: « quatre-vingt-dix minutes », « vingt-cinq minutes »", () => {
  assert.deepEqual(durationsSaid("quatre-vingt-dix minutes"), [90]);
  assert.deepEqual(durationsSaid("vingt-cinq minutes"), [25]);
  assert.deepEqual(durationsSaid("soixante-quinze minutes"), [75]);
  assert.deepEqual(durationsSaid("dix-sept minutes"), [17]);
  assert.deepEqual(durationsSaid("vingt et une minutes"), [21]);
});

test("E8. « j'en commande un. Quarante-cinq minutes. »", () => {
  const r = read(VALVE_ONCE, "J'en commande un. Quarante-cinq minutes.");
  assert.equal(r.dureeMin, 45);
  assert.equal(r.resultat, "piece_a_commander");
});

test("E9. « je reviens dès que la pompe est livrée »", () => {
  const r = read(PUMP_TWICE, "Je reviens dès que la pompe est livrée. Une heure.");
  assert.equal(r.resultat, "piece_a_commander");
  assert.equal(r.piece.libelle, "Pompe de vidange");
  assert.equal(r.dureeMin, 60);
});

test("E10. « changée en deux fois, trente minutes »", () => {
  assert.equal(read(VALVE_ONCE, "Électrovanne changée en deux fois, trente minutes.").dureeMin, 30);
});

test("E11. « il en faut deux, trente minutes sur place » : 30, not 32", () => {
  assert.equal(read(VALVE_ONCE, "Il en faut deux, trente minutes sur place.").dureeMin, 30);
  assert.deepEqual(durationsSaid("deux trente minutes"), [30]);
});

test("E12. two different durations said: none, and the question", () => {
  const r = read(VALVE_ONCE, "Électrovanne remplacée, une heure et demie, puis dix minutes de route.");
  assert.equal(r.dureeMin, null);
  assert.deepEqual(r.questionsAPoser, ASK_TOTAL);
});
