// Run: node --test lib/engine/brief.test.mjs   (from frontend/, no library)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as data from "../data/index.ts";
import { briefDeLaMachine, briefMachineInconnue, compterMots, MOTS_MAX } from "./brief.ts";

const prenoms = new Map(data.getTechnicians().map((t) => [t.matricule, t.prenom]));
const source = {
  getMachine: data.getMachine,
  getVisitsOfMachine: data.getVisitsOfMachine,
  prenomTechnicien: (m) => prenoms.get(m) ?? null,
  clientSousContrat: (c) => data.getClient(c)?.sousContrat ?? false,
};
const brief = (id, date) => briefDeLaMachine(source, id, date);

/** No part reference, no "null", no "undefined" in anything said or asked. */
function assertPropre(b) {
  const textes = [b.texteALire, b.aDemander?.phrase ?? "", b.aDemander?.raison ?? ""];
  for (const t of textes) {
    assert.doesNotMatch(t, /[A-Z]{3,6}-[A-Z]{3}-\d+/, t);
    assert.doesNotMatch(t, /\b(null|undefined)\b/i, t);
    assert.doesNotMatch(t, /—/, t);
  }
  for (const p of b.faits.piecesChangees) assert.doesNotMatch(p.piece, /\d/);
  assert.ok(compterMots(b.texteALire) <= MOTS_MAX, `${compterMots(b.texteALire)} mots : ${b.texteALire}`);
}

test("EQ-116983 : 10 visites, 8 techniciens, électrovanne changée le 26 novembre", () => {
  const r = brief("EQ-116983");
  assert.equal(r.status, 200);
  const b = r.body;
  assert.equal(b.nbVisites, 10);
  assert.equal(b.nbTechniciens, 8);
  assert.equal(b.faits.nbVisites12Mois, 10);
  assert.equal(b.faits.nbTechniciens12Mois, 8);
  assert.match(b.texteALire, /Dix visites en un an/);
  assert.match(b.texteALire, /huit techniciens/);
  assert.match(b.texteALire, /Le 26 novembre, .+ a changé l'électrovanne d'arrivée d'eau/);
  assert.equal(b.faits.pieceRepetee, null);
  assert.equal(b.aDemander, null);
  assert.equal(b.visites.length, 3);
  assert.equal(b.visites.at(-1).date, "2026-11-26");
  assert.equal(b.visites.at(-1).source, "INT-IDF-2026-18173");
  assertPropre(b);
});

test("EQ-242112 : 13 visites, 9 pannes, 11 techniciens, pompe changée 3 fois en moins de 6 mois", () => {
  const b = brief("EQ-242112").body;
  assert.equal(b.nbVisites, 13);
  assert.equal(b.nbTechniciens, 11);
  const visites = data.getVisitsOfMachine("EQ-242112");
  assert.equal(visites.filter((v) => v.type === "depannage").length, 9);
  assert.deepEqual(b.faits.pieceRepetee, { piece: "pompe de vidange", fois: 3, derniere: "2026-04-27" });
  // Two different references, one common name.
  const refs = new Set(visites.flatMap((v) => v.pieces.map((p) => p.ref)).filter((r) => r.startsWith("POMPE")));
  assert.equal(refs.size, 2);
  assert.match(b.texteALire, /^La pompe de vidange a été changée trois fois en moins de six mois/);
  assert.match(b.texteALire, /Cherche la cause plutôt que de la changer encore/);
  assert.match(b.texteALire, /du 19 août n'est pas réglée/);
  assert.equal(b.aDemander.champ, "cause_panne");
  assert.ok(b.aDemander.raison.length > 0);
  assert.ok(b.texteALire.endsWith(b.aDemander.phrase));
  assertPropre(b);
  console.log("EQ-242112 :", b.texteALire, "\n  demande :", JSON.stringify(b.aDemander));
});

test("une machine jamais dépannée : première visite, le dire simplement", () => {
  const machines = JSON.parse(readFileSync(fileURLToPath(new URL("../data/generated/machines.json", import.meta.url)), "utf8"));
  const id = machines.rows.map((r) => r[0]).find((i) => data.getVisitsOfMachine(i).length === 0);
  assert.ok(id, "il existe une machine sans visite");
  const b = brief(id).body;
  assert.equal(b.nbVisites, 0);
  assert.equal(b.nbTechniciens, 0);
  assert.deepEqual(b.visites, []);
  assert.match(b.texteALire, /Première visite sur cette machine/);
  assertPropre(b);
});

test("identifiant inconnu ou invalide : erreurs simples en français", () => {
  const inconnu = brief("EQ-000001");
  assert.equal(inconnu.status, 404);
  assert.equal(inconnu.body.error.code, "machine_inconnue");
  assert.match(inconnu.body.error.message, /Je ne connais pas cette machine/);
  const invalide = brief("../etc/passwd");
  assert.equal(invalide.status, 400);
  assert.equal(invalide.body.error.code, "identifiant_invalide");
  const mauvaiseDate = brief("EQ-116983", "demain");
  assert.equal(mauvaiseDate.status, 400);
  assert.equal(mauvaiseDate.body.error.code, "date_invalide");
  assert.equal(brief("EQ-116983", "2026-02-31").status, 400);
  const lyon = briefMachineInconnue("Vénissieux");
  assert.equal(lyon.aDemander.champ, "machine_id");
  assert.ok(compterMots(lyon.texteALire) <= MOTS_MAX);
});

test("mur de date : jamais une visite de ce jour ou d'après", () => {
  const avant = brief("EQ-116983", "2026-11-26").body;
  assert.equal(avant.nbVisites, 9);
  assert.ok(avant.visites.every((v) => v.date < "2026-11-26"));
  assert.doesNotMatch(avant.texteALire, /26 novembre/);
  assert.equal(avant.visites.at(-1).date, "2026-11-25");
  const apres = brief("EQ-116983", "2026-11-27").body;
  assert.equal(apres.nbVisites, 10);
  // Before any visit: nothing is read.
  const debut = brief("EQ-116983", "2025-12-15").body;
  assert.equal(debut.nbVisites, 0);
  assert.match(debut.texteALire, /Première visite/);
  // Default date is the export day.
  assert.equal(brief("EQ-116983").body.texteALire, brief("EQ-116983", "2026-12-01").body.texteALire);
});

test("500 machines tirées au hasard (graine fixe) : 60 mots au plus, aucune référence", () => {
  const machines = JSON.parse(readFileSync(fileURLToPath(new URL("../data/generated/machines.json", import.meta.url)), "utf8"));
  const ids = machines.rows.map((r) => r[0]);
  let graine = 20261219;
  const hasard = () => {
    graine = (graine * 1664525 + 1013904223) >>> 0;
    return graine / 2 ** 32;
  };
  let plusLong = 0;
  let avecDemande = 0;
  for (let i = 0; i < 500; i++) {
    const id = ids[Math.floor(hasard() * ids.length)];
    const date = ["2026-12-01", "2026-06-15", "2025-09-01"][i % 3];
    const r = brief(id, date);
    assert.equal(r.status, 200, id);
    assertPropre(r.body);
    plusLong = Math.max(plusLong, compterMots(r.body.texteALire));
    if (r.body.aDemander) avecDemande++;
    assert.ok(r.body.visites.every((v) => v.date < date), id);
  }
  console.log(`500 machines : texte le plus long ${plusLong} mots, ${avecDemande} avec une demande`);
});
