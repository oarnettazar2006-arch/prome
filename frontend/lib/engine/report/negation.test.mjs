// Run from frontend/: node --test lib/engine/report/negation.test.mjs
// 15 dictations on two faults found after O12: a part that was NOT changed must never enter the report,
// and a part to order must not get lost when the part and the verb are in two different pieces of the sentence.
import test from "node:test";
import assert from "node:assert/strict";
import { getMachine } from "../../data/index.ts";
import { buildReport } from "./index.ts";

const PUMP_TWICE = "EQ-242112"; // POMPE-FRI-100, 100, 142
const VALVE_ONCE = "EQ-188199"; // ELECV-GLA-100 once
const OVEN_NEW = "EQ-129916"; // no part changed yet

const read = (machineId, text, model = null) => buildReport({ text, machine: getMachine(machineId), model }).compteRendu;
const refsOf = (r) => [r.piece, ...r.autresPieces].filter(Boolean).map((p) => p.libelle);

// ---------- a part that was not changed ----------

test("N1. « pas changé la pompe, juste débouché la vidange » : no part, solved, 65 min", () => {
  const r = read(PUMP_TWICE, "Je n'ai pas changé la pompe, juste débouché la vidange, ça repart. 1h05.");
  assert.equal(r.piece, null);
  assert.equal(r.resultat, "resolu");
  assert.equal(r.dureeMin, 65);
  assert.doesNotMatch(r.texte, /pièce changée|Pompe/);
});

test("N2. « pas eu besoin de changer »", () => {
  const r = read(VALVE_ONCE, "Pas eu besoin de changer l'électrovanne, un nettoyage a suffi, c'est reparti. Vingt minutes.");
  assert.equal(r.piece, null);
  assert.equal(r.resultat, "resolu");
  assert.equal(r.dureeMin, 20);
});

test("N3. « sans changer »", () => {
  const r = read(PUMP_TWICE, "Réparé sans changer la pompe de vidange, un joint desserré. Quarante minutes.");
  assert.equal(r.piece, null);
  assert.equal(r.cause, "un joint desserré");
  assert.equal(r.dureeMin, 40);
});

test("N4. « j'ai failli changer »", () => {
  const r = read(PUMP_TWICE, "J'ai failli changer la pompe mais le flexible était bouché, nettoyé, ça repart. Une heure.");
  assert.equal(r.piece, null);
  assert.equal(r.resultat, "resolu");
  assert.equal(r.cause, "le flexible était bouché");
});

test("N5. « ce n'était pas la pompe, j'ai changé l'électrovanne »", () => {
  const r = read(PUMP_TWICE, "Ce n'était pas la pompe, j'ai changé l'électrovanne. Une demi-heure.");
  assert.deepEqual(refsOf(r), ["Électrovanne d'arrivée d'eau"]);
  assert.equal(r.dureeMin, 30);
});

test("N6. the mixed case: « pas changé la pompe mais remplacé l'électrovanne » keeps the valve", () => {
  const r = read(PUMP_TWICE, "Pas changé la pompe mais remplacé l'électrovanne, une heure.");
  assert.deepEqual(refsOf(r), ["Électrovanne d'arrivée d'eau"]);
  assert.equal(r.resultat, "resolu");
});

test("N6b. the mixed case with « et »", () => {
  const r = read(PUMP_TWICE, "Je n'ai pas changé la pompe et j'ai remplacé l'électrovanne, une heure.");
  assert.deepEqual(refsOf(r), ["Électrovanne d'arrivée d'eau"]);
});

test("N7. « jamais eu à remplacer » : no part, nothing changed", () => {
  const r = read(OVEN_NEW, "Je n'ai jamais eu à remplacer le compresseur, le thermostat était réglé trop bas, réglé. Quinze minutes.");
  assert.equal(r.piece, null);
  assert.equal(r.dureeMin, 15);
});

test("N8. « rien changé »", () => {
  const r = read(VALVE_ONCE, "Rien changé, pas de pièce, juste resserré les connexions, ok. Dix minutes.");
  assert.equal(r.piece, null);
  assert.equal(r.resultat, "resolu");
  assert.equal(r.dureeMin, 10);
});

test("N9. « pas touché à la pompe, changé le contacteur »", () => {
  const r = read(PUMP_TWICE, "Je n'ai pas touché à la pompe, j'ai changé le contacteur. Quarante-cinq minutes.");
  assert.equal(r.piece.candidats[0].ref.startsWith("CONTA-"), true);
  assert.equal(r.autresPieces.length, 0);
  assert.equal(r.dureeMin, 45);
});

test("N10. « pas réparé » is not a success", () => {
  const r = read(VALVE_ONCE, "Je n'ai pas réparé, il faut revenir. Une heure.");
  assert.equal(r.resultat, "non_resolu");
  assert.equal(r.dureeMin, 60);
});

test("N11. the model cannot bring a negated part back through its own sentence", () => {
  const said = "Je n'ai pas changé la pompe, juste débouché la vidange, ça repart. 1h05.";
  const r = read(PUMP_TWICE, said, { resultat: "resolu", cause: null, texte: "Pompe changée, la vidange repart." });
  assert.doesNotMatch(r.texte, /changée/);
});

// ---------- a part to order ----------

test("C1. the part in the first piece, the verb in the last", () => {
  const r = read(VALVE_ONCE, "Il me faut une électrovanne, je l'ai pas dans le camion, je la commande. Vingt-cinq minutes.");
  assert.equal(r.resultat, "piece_a_commander");
  assert.equal(r.piece.libelle, "Électrovanne d'arrivée d'eau");
  assert.equal(r.piece.ref, "ELECV-GLA-100");
  assert.equal(r.dureeMin, 25);
  assert.deepEqual(r.questionsAPoser, []);
});

test("C2. the part said first, « à commander » after", () => {
  const r = read(OVEN_NEW, "Compresseur grillé, je n'ai pas la référence, à commander. Une heure et demie.");
  assert.equal(r.resultat, "piece_a_commander");
  assert.equal(r.piece.libelle, "Compresseur hermétique");
  assert.equal(r.dureeMin, 90);
});

test("C3. two parts to order", () => {
  const r = read(PUMP_TWICE, "On a besoin d'une pompe de vidange et d'un filtre, rien dans le camion, on commande tout. Une heure.");
  assert.equal(r.resultat, "piece_a_commander");
  assert.equal(r.piece.libelle, "Pompe de vidange");
  assert.equal(r.autresPieces.length, 1);
});

test("C4. nothing says which part: the question is the part", () => {
  const r = read(VALVE_ONCE, "Pas la bonne pièce, il faut commander.");
  assert.equal(r.resultat, "piece_a_commander");
  assert.equal(r.piece, null);
  assert.deepEqual(r.questionsAPoser, ["Quelle pièce faut-il commander ?"]);
});

// ---------- other ways to say it ----------

test("N12. « plus besoin de changer », « inutile de remplacer », « ça marche » as a success", () => {
  const a = read(PUMP_TWICE, "Plus besoin de changer la pompe, c'était le tuyau, ça marche. Trente minutes.");
  assert.equal(a.piece, null);
  assert.equal(a.resultat, "resolu");
  const b = read(PUMP_TWICE, "Inutile de remplacer la pompe, vidange nettoyée. Dix minutes.");
  assert.equal(b.piece, null);
  const c = read(PUMP_TWICE, "Ça marche toujours pas, trente minutes.");
  assert.equal(c.resultat, "non_resolu");
});
