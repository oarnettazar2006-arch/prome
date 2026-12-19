// npm --prefix frontend run eval
// The standing exam, case by case. Two faults are never accepted: a wrong client, and an invented part.
// Everything else is measured and shown, failures included.
import { runExam } from "./run.ts";

const exam = runExam();

console.log(`\nL'examen de Prome : ${exam.justes} cas justes sur ${exam.cas}, en ${exam.dureeMs} ms\n`);
for (const { nom, cas, justes } of exam.familles) console.log(`${justes === cas ? "✔" : "○"} ${nom.padEnd(22)} ${justes}/${cas}`);

if (exam.echecs.length > 0) {
  console.log("\nCe qui ne marche pas encore :");
  for (const { id, dit, ecart } of exam.echecs) console.log(`  ${id.padEnd(12)} « ${dit} »\n${" ".repeat(15)}${ecart}`);
}

const limits = [
  ["mauvais client affirmé", exam.mauvaisClients],
  ["pièce inventée", exam.piecesInventees],
];
console.log("");
for (const [name, count] of limits) console.log(`${count === 0 ? "✔" : "✖"} ${name} : ${count} (aucun accepté)`);
process.exit(limits.every(([, count]) => count === 0) ? 0 : 1);
