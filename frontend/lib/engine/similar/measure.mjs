// Similar breakdowns with and without the Mac, on sentences said in other words than the history.
//
//   node lib/engine/similar/measure.mjs <mac.json> [phrases.json | phrases-blind.json]     (from frontend/)
//
// phrases.json: 20 sentences committed before any search. senses.ts was written after reading their result,
// so they no longer measure it. phrases-blind.json: 40 sentences written by an agent that had seen nothing,
// and measured once, after senses.ts was committed.
// <mac.json>: for each sentence, the cases given by the Mac engine, `[{ "cases": [{ "id", "distance" }] }]`.
// A case is right when the words of that past client have the meaning of the sentence.
import { readFileSync } from "node:fs";
import { getAllVisits, getMachine } from "../../data/index.ts";
import { byWords, countReadable, fromMac, similarBreakdowns } from "./index.ts";

const { before, senses, phrases } = JSON.parse(
  readFileSync(new URL(`./${process.argv[3] ?? "phrases.json"}`, import.meta.url), "utf8"),
);
const mac = JSON.parse(readFileSync(process.argv[2], "utf8"));

const flat = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/'/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const means = (sense, words) => new RegExp(senses[sense]).test(flat(words));

/** Share of the breakdowns of this machine type that have the right meaning: what chance would find. */
function chance({ type, sense }) {
  const all = getAllVisits().filter(
    (v) => v.type === "depannage" && v.statut === "terminee" && v.symptome && v.date < before && v.machineId && getMachine(v.machineId)?.type === type,
  );
  return all.filter((v) => means(sense, v.symptome)).length / all.length;
}

// words: what the app shows without the Mac. mac: the Mac alone. both: what the app shows with the Mac.
const NAMES = ["words", "mac", "both"];
const total = { ...Object.fromEntries(NAMES.map((name) => [name, { found: 0, right: 0, hit: 0 }])), chance: 0 };
phrases.forEach((p, i) => {
  const q = { symptom: p.said, type: p.type, marque: null, before };
  const lists = { words: byWords(q), mac: fromMac(q, mac[i].cases, false), both: similarBreakdowns(q, mac[i].cases).list };
  const cells = Object.entries(lists).map(([name, list]) => {
    const right = list.filter((x) => means(p.sense, x.motsDuClient)).length;
    total[name].found += list.length;
    total[name].right += right;
    if (right > 0) total[name].hit++;
    return `${name} ${right}/${list.length}`;
  });
  const c = chance(p);
  total.chance += c;
  console.log(`${String(i + 1).padStart(2)}. ${p.said} (${p.sense}, ${countReadable(q)} pannes, hasard ${Math.round(100 * c)} %)\n    ${cells.join("   ")}`);
  for (const [name, list] of Object.entries(lists)) console.log(`    ${name.padEnd(5)} ${[...new Set(list.map((x) => flat(x.motsDuClient)))].join(" | ") || "rien"}`);
});
const n = phrases.length;
for (const name of NAMES) {
  const t = total[name];
  console.log(`${name} : ${t.right} cas justes sur ${t.found} montrés, ${3 * n} possibles. Au moins un juste : ${t.hit} phrases sur ${n}.`);
}
console.log(`hasard : ${((3 * total.chance)).toFixed(1)} cas justes sur ${3 * n}.`);
