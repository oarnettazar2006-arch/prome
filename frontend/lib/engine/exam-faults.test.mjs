// Run from frontend/: node --test lib/engine/exam-faults.test.mjs
// Three faults found by the standing exam (lib/harness/evals). These sentences were written before the fix, with
// their answer, and half of them are traps for the fix itself. The exam keeps its own cases: it stays the judge.
import test from "node:test";
import assert from "node:assert/strict";
import { getMachine } from "../data/index.ts";
import { buildAnswer } from "./call/index.ts";
import { readByRules } from "./call/rules.ts";
import { familleDe } from "./recurrence.ts";
import { buildReport } from "./report/index.ts";

const FRIDGE = "EQ-166809"; // Armoire réfrigérée Inoxa

const dictate = (text) => buildReport({ text, machine: getMachine(FRIDGE), model: null }).compteRendu;
const families = (r) => [r.piece, ...r.autresPieces].filter(Boolean).map((p) => familleDe(p.candidats[0].ref)).sort();

// ---------- 1. a duration with something taken off ----------

const DURATIONS = [
  ["Thermostat remplacé, une heure moins dix.", 50],
  ["Deux heures moins vingt, sonde changée.", 100],
  // The voice cuts the duration in two.
  ["Filtre changé, trois heures, moins le quart.", 165],
  // Nothing is taken off here.
  ["Contacteur changé, une heure et demie plus ou moins.", 90],
  // Times of the day, not a duration.
  ["Arrivé à neuf heures moins dix, reparti à onze heures.", null],
  // Not a number anyone can write down.
  ["Joint changé, un peu moins d'une heure.", null],
];
for (const [said, minutes] of DURATIONS)
  test(`duration: ${said}`, () => assert.equal(dictate(said).dureeMin, minutes));

// ---------- 2. a machine that gives up, a kitchen at a standstill, a cold that climbs ----------

const LEVELS = [
  ["Le piano a lâché ce midi, on est à l'arrêt en cuisine avec la salle pleine.", ["P1"]],
  ["Le frigo nous a lâchés cette nuit, tous mes fromages sont dedans.", ["P1"]],
  ["Le lave-vaisselle vient de nous lâcher, on a quatre-vingts couverts ce soir.", ["P1"]],
  ["Ma vitrine remonte depuis ce matin, les éclairs sont tout mous.", ["P1", "P2"]],
  // The same words, for something small.
  ["La poignée du four a lâché, mais il chauffe normalement.", ["P3"]],
  ["Le store de la vitrine remonte mal, mais elle reste bien froide.", ["P3"]],
];
const level = (text) => buildAnswer({ moteur: "cloud", text, heard: readByRules(text) }).gravite;
for (const [said, accepted] of LEVELS)
  test(`level: ${said}`, () => assert.ok(accepted.includes(level(said).niveau), JSON.stringify(level(said))));

// ---------- 3. a part that is missing is not a part that was left alone ----------

const ORDERS = [
  ["Toujours en panne, il n'y avait plus de contacteur au magasin, je le commande. Vingt minutes.", "piece_a_commander", ["CONTA"], 20],
  ["Pas pu réparer, je n'ai pas de thermostat sur moi, à commander.", "piece_a_commander", ["THERM"], null],
  ["La machine n'est pas réparée, il me manque un détendeur et je n'ai pas le filtre non plus, les deux sont à commander. Une heure.", "piece_a_commander", ["DETEN", "FILTR"], 60],
  // Missing, but nothing to order: what was done is the only thing to write.
  ["Je n'avais pas le joint et j'ai changé la sonde, ça repart. Une heure.", "resolu", ["SONDE"], 60],
  ["Je n'ai pas commandé le compresseur, j'ai nettoyé le condenseur, ça repart. Dix minutes.", "resolu", [], 10],
  ["Il n'y a pas de joint à commander, un réglage de la porte et c'est bon. Dix minutes.", "resolu", [], 10],
];
for (const [said, result, parts, minutes] of ORDERS)
  test(`order: ${said}`, () => {
    const r = dictate(said);
    assert.deepEqual([r.resultat, families(r), r.dureeMin], [result, parts, minutes]);
  });

// ---------- written after the fix, to try to break it ----------

test("durations: what is taken off must be clear, and « il a » is not « à »", () => {
  const cases = [
    ["Sonde changée, deux heures moins deux pauses.", null],
    ["Sonde changée, deux heures moins la pause.", null],
    ["Sonde changée, deux heures, moins longtemps que prévu.", 120],
    ["Sonde changée, deux heures moins cinq minutes.", 115],
    ["Sonde changée, 2h moins le quart.", 105],
    ["Sonde changée, on a deux heures de main d'œuvre.", 120],
    ["Sonde changée, de neuf heures à onze heures.", null],
    ["Sonde changée, moins d'une heure de route et quarante minutes sur place.", 40],
  ];
  for (const [said, minutes] of cases) assert.equal(dictate(said).dureeMin, minutes, said);
});

test("parts: good news, or a part that works, is not a part to order", () => {
  const cases = [
    ["Il n'y a pas de fuite de fluide, le compresseur est à commander. Une heure.", ["COMP"]],
    ["Il n'y a pas de sonde en défaut, c'est le compresseur, à commander. Une heure.", ["COMP"]],
    ["On n'avait pas le détendeur, je le commande. Une heure.", ["DETEN"]],
  ];
  for (const [said, parts] of cases) {
    const r = dictate(said);
    assert.deepEqual([r.resultat, families(r)], ["piece_a_commander", parts], said);
  }
  assert.equal(dictate("Pas pu trouver la cause, faut commander une sonde peut-être. Une heure.").resultat, null);
  assert.equal(dictate("Rien à commander, c'est réparé. Une heure.").resultat, "resolu");
});

test("levels: a planned stop, someone who climbs or a soft seal is not urgent", () => {
  const quiet = [
    "La cuisine est à l'arrêt pour travaux, je veux décaler l'entretien.",
    "Le congélateur est à l'arrêt pendant les vacances, c'est pour l'entretien.",
    "La cuisine n'est pas à l'arrêt, c'est juste la porte du four qui grince.",
    "Je monte vous ouvrir, la vitrine fait un petit bruit.",
    "Le joint de la vitrine est tout mou, mais elle reste à trois degrés.",
  ];
  for (const said of quiet) assert.equal(level(said).niveau, "P3", `${said} ${JSON.stringify(level(said))}`);
  // Still heard when the rest of the sentence is about something small.
  assert.equal(level("La porte grince et le four a lâché.").niveau, "P2");
  assert.equal(level("Le four fait des siennes, la cuisine est à l'arrêt.").niveau, "P1");
  assert.equal(level("La machine à glaçons est à l'arrêt depuis hier.").niveau, "P2");
});

// ---------- given with the task ----------

test("a freezer that climbs with soft ice cream is urgent, a bad door or a quote is not", () => {
  assert.ok(["P1", "P2"].includes(level("Le congélateur remonte, les glaces sont molles.").niveau));
  assert.equal(level("La porte du four ferme mal.").niveau, "P3");
  assert.equal(level("Je voudrais un devis.").niveau, "P3");
});
