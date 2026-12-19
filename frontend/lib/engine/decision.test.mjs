// Run: npm --prefix frontend run test:engine   (node --test, no library)
import test from "node:test";
import assert from "node:assert/strict";
import { decide, decisionDirection, explain, LIMITES, BUDGET_HT } from "./decision.ts";
import * as data from "../data/index.ts";

const input = () => ({
  visits: data.getAllVisits(),
  technicians: data.getTechnicians(),
  vanLines: data.getVanStockLines(),
  part: (ref) => {
    const p = data.getPart(ref);
    return p ? { libelle: p.libelle, prixAchatHt: p.prixAchatHt } : undefined;
  },
});

test("figures recomputed from the dataset", () => {
  const r = decide(input());
  assert.equal(r.nbCamions, 44);
  assert.equal(r.nbCouples, 484);
  assert.equal(r.coutHt, 9931);
  assert.ok(r.coutHt < BUDGET_HT);
  assert.equal(r.ideal, 398);
  assert.deepEqual(r.kitPresent, { servies: 1004, demandes: 1184 });
  assert.deepEqual(r.demandePresente, { servies: 1004, demandes: 3996 });
  assert.equal(r.avecRuptures, 337);
  assert.equal(r.prudent, 300);
  assert.equal(r.achatRemplacementsHt, 10662);
  assert.equal(r.chosen.reduce((s, c) => s + c.retoursEvites, 0), r.ideal);
});

test("the three effects are ordered and explained", () => {
  const r = decide(input());
  assert.ok(r.prudent <= r.avecRuptures && r.avecRuptures <= r.ideal);
  assert.equal(r.prudent % 50, 0);
  const e = explain(r);
  for (const k of ["ideal", "avecRuptures", "prudent"]) assert.ok(e[k].phrase.length > 40);
});

test("changing the visits of year 2 does not change the chosen list", () => {
  const base = input();
  const a = decide(base);
  // Year 2 visits: delete half of them, and wipe the parts cited in the rest.
  const changed = base.visits
    .filter((v, i) => !(v.date && v.date >= "2025-12-01") || i % 2 === 0)
    .map((v) => (v.date && v.date >= "2025-12-01" ? { ...v, piecesCitees: [] } : v));
  const b = decide({ ...base, visits: changed });
  const list = (r) => r.chosen.map((c) => `${c.metier}|${c.ref}|${c.vans.join(",")}`);
  assert.deepEqual(list(b), list(a));
  assert.equal(b.coutHt, a.coutHt);
  assert.notEqual(b.ideal, a.ideal);
});

test("changing the visits of year 1 does change the list", () => {
  const base = input();
  const changed = base.visits.filter((v) => !(v.date && v.date < "2025-12-01" && v.date >= "2025-06-01"));
  const b = decide({ ...base, visits: changed });
  assert.notDeepEqual(b.chosen.map((c) => c.ref), decide(base).chosen.map((c) => c.ref));
});

test("a pair with two stock lines uses the largest target", () => {
  const base = input();
  const lines = base.vanLines;
  const dup = Object.values(
    lines.reduce((m, l) => ((m[l.matricule + l.ref] ??= []).push(l), m), {}),
  ).filter((g) => g.length > 1 && g.some((l) => (l.cible ?? 0) > 0) && g.some((l) => !(l.cible > 0)));
  assert.ok(dup.length > 0, "the dataset has such pairs");
  const r = decide(base);
  for (const c of r.chosen)
    for (const g of dup) if (g[0].ref === c.ref) assert.ok(!c.vans.includes(g[0].matricule));
});

test("nothing is bought above the budget, and a small budget buys less", () => {
  const base = input();
  const small = decide({ ...base, budgetHt: 1000 });
  assert.ok(small.coutHt < 1000);
  assert.ok(small.ideal < decide(base).ideal);
});

test("decision card and response shape", () => {
  const d = decisionDirection();
  assert.equal(d.carte.gain_type, "estime");
  assert.equal(d.carte.espace, "direction");
  assert.equal(d.carte.statut, "en_attente");
  assert.match(d.carte.recommandation, /10 000 €/);
  assert.match(d.carte.recommandation, /environ 300 retours/);
  assert.match(d.carte.suivi, /10 camions/);
  assert.match(d.carte.suivi, /34 autres/);
  assert.equal(d.effets.prudent.retours, 300);
  assert.equal(d.pieces.reduce((s, p) => s + p.nbCamions, 0), 484);
  assert.ok(d.pieces.every((p) => p.libelle && p.prixAchatHt > 0 && p.nbCamions > 0));
  assert.equal(d.limites, LIMITES);
  assert.ok(!/la bonne pièce pour chaque/i.test(JSON.stringify(d)));
  assert.ok(!/[—–]/.test(JSON.stringify(d)), "no em dash");
});
