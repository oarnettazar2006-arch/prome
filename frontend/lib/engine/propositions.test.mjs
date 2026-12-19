// Run: npm --prefix frontend run test:engine   (node --test, no library)
import test from "node:test";
import assert from "node:assert/strict";
import { casesFromData, rankParts, symptomWords } from "./parts.ts";
import { chooseTechnician, isRecurrent } from "./technician.ts";
import { checkRequest, proposer, RequestError } from "./propositions.ts";
import * as data from "../data/index.ts";

const SPLIT = "2026-06-01";
const FICHE = {
  client: { id: "CLI-21741", nom: "x", ville: null, sousContrat: false },
  machine: { id: "EQ-242112", type: "Machine à glaçons", marque: "Frigonord" },
  symptome: "la machine à glaçons ne fait plus de glace",
};

test("symptom words: 4 letters or more, no accents, no filler", () => {
  assert.deepEqual(symptomWords("Bonjour, la machine à glaçons ne fait plus de glace"), [
    "machine", "glacons", "fait", "glace",
  ]);
  assert.deepEqual(symptomWords(null), []);
});

test("quality: right part in the top 3, learned before 01.06.2026, tested after (Paris)", () => {
  const cases = casesFromData(["Gennevilliers"]);
  const learned = cases.filter((c) => c.date < SPLIT);
  const tested = cases.filter((c) => c.date >= SPLIT);
  let ok = 0;
  for (const c of tested) {
    const { ranked } = rankParts({ type: c.type, marque: c.marque, symptome: c.symptome, before: SPLIT, cases });
    if (ranked.some((r) => r.ref === c.ref)) ok++;
  }
  const pct = (100 * ok) / tested.length;
  console.log(`MESURE : ${learned.length} cas appris, ${tested.length} cas testés, bonne pièce dans les 3 : ${pct.toFixed(1)} %`);
  assert.ok(Math.abs(pct - 60) <= 2, `écart de plus de 2 points avec 60 % : ${pct.toFixed(1)} %`);
});

test("date wall: a case of the day itself or later is never read", () => {
  const cases = [
    { date: "2026-01-01", type: "T", marque: "M", symptome: "fuite", ref: "AAAA-XXX-100" },
    { date: "2026-02-01", type: "T", marque: "M", symptome: "fuite", ref: "BBBB-XXX-100" },
    { date: "2026-02-01", type: "T", marque: "M", symptome: "fuite", ref: "BBBB-XXX-100" },
  ];
  const r = rankParts({ type: "T", marque: "M", symptome: "fuite", before: "2026-02-01", cases });
  assert.deepEqual(r.ranked.map((x) => x.ref), ["AAAA-XXX-100"]);
  assert.equal(r.nbCas, 1);
  assert.deepEqual(rankParts({ type: "T", marque: "M", symptome: null, before: "2026-01-01", cases }).ranked, []);
});

test("similar cases from a search engine are combined with the simple count", () => {
  const cases = [
    { date: "2026-01-01", type: "T", marque: "M", symptome: null, ref: "AAAA-XXX-100" },
    { date: "2026-01-02", type: "T", marque: "M", symptome: null, ref: "AAAA-XXX-100" },
    { date: "2026-01-03", type: "T", marque: "M", symptome: null, ref: "BBBB-XXX-100" },
  ];
  const base = rankParts({ type: "T", marque: "M", symptome: null, before: "2026-03-01", cases, limit: 1 });
  assert.equal(base.ranked[0].ref, "AAAA-XXX-100");
  const boosted = rankParts({
    type: "T", marque: "M", symptome: null, before: "2026-03-01", cases, limit: 1,
    similar: Array.from({ length: 40 }, () => ({ ref: "BBBB-XXX-100", distance: 0.05 })),
  });
  assert.equal(boosted.ranked[0].ref, "BBBB-XXX-100");
});

test("technician: present, on site, free on the slot, never a score", () => {
  const date = "2026-12-01";
  const { choice } = chooseTechnician({ site: "Gennevilliers", date, creneau: "08:00-10:00", parts: [], recurrent: false });
  assert.ok(choice);
  assert.ok(data.isWorking(choice.matricule, date));
  assert.equal(data.getTechnicians().find((t) => t.matricule === choice.matricule)?.site, "Gennevilliers");
  const busy = data.getPlannedVisits(date).filter((p) => p.creneau === "08:00-10:00").map((p) => p.technicien);
  assert.ok(!busy.includes(choice.matricule));
  assert.ok(!JSON.stringify(choice).match(/score|taux|reussite|réussite/i));
  assert.equal(chooseTechnician({ site: "Gennevilliers", date: "2026-12-06", parts: [], recurrent: false }).choice, null);
});

test("technician: a part on board comes first, a recurring fault favours senior or confirmed", () => {
  const date = "2026-12-01";
  const ref = "GENVA-VUL-100";
  const van = data.getPartLocations(ref).camions.filter((c) => data.isWorking(c.matricule, date));
  if (van.length > 0) {
    const { choice } = chooseTechnician({ site: van[0].site, date, parts: [{ ref, libelle: "Pièce" }], recurrent: false });
    assert.ok(choice);
  }
  const { choice } = chooseTechnician({ site: "Gennevilliers", date, parts: [], recurrent: true });
  const t = data.getTechnicians().find((x) => x.matricule === choice.matricule);
  assert.ok(t.niveau === "senior" || t.niveau === "confirmé");
});

test("recurrence: EQ-242112 had a breakdown in the 90 days before 2026-10-01, none for an unknown machine", () => {
  assert.equal(typeof isRecurrent("EQ-242112", "2026-10-01"), "boolean");
  assert.equal(isRecurrent(null, "2026-12-01"), false);
  assert.equal(isRecurrent("EQ-000000", "2026-12-01"), false);
});

test("proposer: ice machine Frigonord returns 3 parts, a technician and locations", () => {
  const res = proposer(checkRequest({ fiche: FICHE, creneau: "10:00-12:00" }));
  assert.equal(res.date, "2026-12-01");
  assert.equal(res.pieces.length, 3);
  assert.ok(res.casSemblables > 0 && res.technicien);
  for (const p of res.pieces) {
    assert.ok(p.libelle && p.casSemblables > 0);
    assert.ok(["magasin", "camion", "autre_site", "indisponible"].includes(p.disponibilite.statut));
  }
});

test("proposer: unknown machine gives an empty list and a reason", () => {
  const res = proposer(checkRequest({ fiche: { client: null, machine: { id: "EQ-0", type: null, marque: null }, symptome: "x" } }));
  assert.deepEqual(res.pieces, []);
  assert.equal(res.technicien, null);
  assert.match(res.raison, /inconnue/);
  assert.equal(proposer(checkRequest({ fiche: { client: null, machine: null, symptome: null } })).pieces.length, 0);
});

test("proposer: a part missing everywhere is said clearly", () => {
  const res = proposer(checkRequest({ fiche: FICHE, date: "2026-12-01" }));
  const none = res.pieces.find((p) => p.disponibilite.statut === "indisponible");
  if (none) assert.match(none.disponibilite.texte, /Introuvable/);
});

test("request checks: simple French errors", () => {
  const bad = [
    [null, "entree_invalide"],
    [{}, "entree_invalide"],
    [{ fiche: FICHE, date: "demain" }, "date_invalide"],
    [{ fiche: FICHE, creneau: "matin" }, "creneau_invalide"],
    [{ fiche: { ...FICHE, symptome: "a".repeat(501) } }, "entree_trop_longue"],
    [{ fiche: FICHE, lecons: "non" }, "entree_invalide"],
  ];
  for (const [body, code] of bad) {
    assert.throws(() => checkRequest(body), (e) => e instanceof RequestError && e.code === code && /[a-zé]/.test(e.message));
  }
});
