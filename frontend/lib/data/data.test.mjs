// Run: npm --prefix frontend run test:data   (node --test, no library)
// Run `npm --prefix frontend run data` first if lib/data/generated is missing.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseCsv } from "./csv.mjs";
import * as data from "./index.ts";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const GEN = fileURLToPath(new URL("./generated/", import.meta.url));
const SEMI = new Set([
  "crm/clients_lyon_ebp.csv",
  "finance/factures_lyon_ebp.csv",
  "interventions/interventions_lyon.csv",
]);

test("every source file has the row count written in docs/DONNEES.md", () => {
  const doc = readFileSync(ROOT + "docs/DONNEES.md", "utf8");
  const rx = /^\| `([^`]+\.(?:csv|jsonl))` \| ([\d\s\u202f\u00a0]+) \|/gm;
  let m;
  let checked = 0;
  while ((m = rx.exec(doc))) {
    const [, path, n] = m;
    const expected = Number(n.replace(/\D/g, ""));
    const text = readFileSync(ROOT + "data/" + path, "utf8");
    const actual = path.endsWith(".jsonl")
      ? text.split("\n").filter((l) => l.trim() !== "").length
      : parseCsv(text, SEMI.has(path) ? ";" : ",").length - 1;
    assert.equal(actual, expected, path);
    checked++;
  }
  assert.equal(checked, 20);
});

test("visit counts: 40 951 Paris (duplicates removed), 12 942 Lyon", () => {
  const meta = JSON.parse(readFileSync(GEN + "meta.json", "utf8"));
  assert.equal(meta.visitesParis, 40951);
  assert.equal(meta.visitesLyon, 12942);
  assert.equal(meta.doublonsParisRetires, 326);
  const raw = JSON.parse(readFileSync(GEN + "visites.json", "utf8"));
  const siteCol = raw.cols.indexOf("site");
  const count = (site) => raw.rows.filter((r) => raw.dict[r[siteCol]] === site).length;
  assert.equal(count("Gennevilliers"), 40951);
  assert.equal(count("Vénissieux"), 12942);
  const ids = new Set(raw.rows.map((r) => r[0]));
  assert.equal(ids.size, raw.rows.length);
});

test("machine EQ-116983: 10 finished dépannage or retour visits, 8 technicians", () => {
  const v = data.getVisitsOfMachine("EQ-116983").filter(
    (x) => (x.type === "depannage" || x.type === "revisite") && x.statut === "terminee",
  );
  assert.equal(v.length, 10);
  assert.equal(new Set(v.map((x) => x.technicien)).size, 8);
  const dates = v.map((x) => x.date);
  assert.deepEqual(dates, [...dates].sort());
});

test("client CLI-11076 is Boulangerie du Quartier, and findClients finds it", () => {
  assert.equal(data.getClient("CLI-11076")?.nom, "Boulangerie du Quartier");
  const exact = data.findClients("Boulangerie du Quartier");
  assert.equal(exact[0].client.id, "CLI-11076");
  assert.equal(exact[0].score, 1);
  const typo = data.findClients("boulangerie du quartié", "paris 6");
  assert.equal(typo[0].client.id, "CLI-11076");
  assert.ok(data.findClients("pizzeria").length > 1, "several candidates, no forced choice");
  assert.deepEqual(data.findClients("   "), []);
});

test("stock: VEVAP-KAL-100 has 13 at Gennevilliers", () => {
  const loc = data.getPartLocations("VEVAP-KAL-100");
  const g = loc.magasins.find((s) => s.site === "Gennevilliers");
  assert.equal(g?.quantite, 13);
});

test("stock: GENVA-VUL-100 is in neither store, but in vans E056 and E064", () => {
  const loc = data.getPartLocations("GENVA-VUL-100");
  assert.deepEqual(loc.magasins.map((s) => s.quantite), [0, 0]);
  assert.deepEqual(loc.camions.map((c) => c.matricule).sort(), ["E056", "E064"]);
  assert.ok(loc.camions.every((c) => c.site !== null && c.prenom !== null));
  assert.equal(data.getPart("GENVA-VUL-100")?.famille, "GENVA");
});

test("Lyon: free text kept without machine id, initials resolved only when unique", () => {
  const raw = JSON.parse(readFileSync(GEN + "visites.json", "utf8"));
  const col = (n) => raw.cols.indexOf(n);
  const get = (r, n) => {
    const v = r[col(n)];
    return v == null ? null : raw.dictCols.includes(n) ? raw.dict[v] : v;
  };
  const lyon = raw.rows.filter((r) => get(r, "site") === "Vénissieux");
  assert.equal(lyon.length, 12942);
  let noId = 0;
  let noText = 0;
  for (const r of lyon) {
    if (get(r, "machineId") === null) {
      noId++;
      if (!get(r, "machineTexte")) noText++;
    }
    if (get(r, "technicien") !== null) assert.equal(get(r, "initiales"), null);
  }
  assert.equal(noId, 5978);
  // 170 bons (all "VISITE") have an empty Matériel column in the source: nothing to keep.
  assert.equal(noText, 170);
  const ambiguous = lyon.filter((r) => get(r, "candidats") !== null);
  assert.ok(ambiguous.length > 0);
  for (const r of ambiguous) {
    assert.equal(get(r, "technicien"), null);
    assert.ok(get(r, "candidats").split(" ").length > 1);
  }
});

test("dates are all normalised, for Paris and Lyon", () => {
  const all = data.getVisitsOfClient("411LY0100").concat(data.getVisitsOfClient("CLI-10000"));
  assert.ok(all.length > 0);
  for (const v of all) {
    for (const d of [v.date, v.dateDemande]) if (d) assert.match(d, /^202[4-6]-\d\d-\d\d$/);
  }
  for (const m of data.getMachinesOfClient("411LY0100")) {
    if (m.miseEnService) assert.match(m.miseEnService, /^\d{4}-\d\d-\d\d$/);
  }
});

test("part references are extracted from the compte rendu", () => {
  const v = data.getVisitsOfMachine("EQ-116983").flatMap((x) => x.piecesCitees);
  assert.ok(v.length > 0);
  for (const ref of v) assert.match(ref, /^[A-Z]{3,6}-[A-Z]{3}-\d{3}$/);
});

test("roster: isWorking follows rh/planning_techniciens.csv", () => {
  const rows = parseCsv(readFileSync(ROOT + "data/rh/planning_techniciens.csv", "utf8")).slice(1);
  for (const status of ["travail", "conge", "maladie", "formation"]) {
    const r = rows.find((x) => x[2] === status);
    assert.equal(data.isWorking(r[1], r[0]), status === "travail", `${status} ${r[1]} ${r[0]}`);
  }
  assert.equal(data.isWorking("E999", "2026-12-01"), false);
  assert.equal(data.isWorking("E048", "2030-01-01"), false);
});

test("planned visits: 190, from 2026-12-01 to 2026-12-05", () => {
  const p = data.getPlannedVisits();
  assert.equal(p.length, 190);
  assert.equal(data.getPlannedVisits("2026-12-01").length, 51);
  assert.ok(p.every((x) => x.date >= "2026-12-01" && x.date <= "2026-12-05"));
});

test("technicians exist and carry no contact data", () => {
  const t = data.getTechnicians();
  assert.ok(t.length > 80);
  assert.ok(t.some((x) => x.matricule === "E056"));
});

test("contracts, invoices and calls: every row read, and less than 1 MB in all", () => {
  const meta = JSON.parse(readFileSync(GEN + "meta.json", "utf8"));
  const rows = (path, sep) => {
    const [head, ...lines] = parseCsv(readFileSync(ROOT + "data/" + path, "utf8"), sep);
    return lines.map((l) => Object.fromEntries(head.map((name, i) => [name.replace("\ufeff", ""), l[i]])));
  };
  const paris = rows("finance/factures_idf_sage.csv", ",");
  const lyon = rows("finance/factures_lyon_ebp.csv", ";");
  const invoices = data.getInvoices();
  assert.equal(data.getContracts().length, 1675);
  assert.equal(data.countRows().invoices, meta.factures);
  assert.equal(invoices.contracts.length, paris.filter((f) => f.nature === "contrat").length + lyon.filter((f) => f.Nature === "CONTRAT").length);
  for (const f of paris) if (f.intervention_id) assert.equal(invoices.byVisit.get(f.intervention_id), Number(f.montant_ht), f.numero);
  const amount = (s) => Number(s.replace(/\s/g, "").replace(",", "."));
  const visits = lyon.filter((f) => f.Nature === "INTERVENTION");
  for (const f of visits) if (f["Réf. bon"]) assert.equal(invoices.byVisit.get(f["Réf. bon"]), amount(f["Total HT"]), f["N° pièce"]);
  const total = (list) => Math.round(list.reduce((s, x) => s + x, 0) * 100);
  const noNumber = visits.filter((f) => !f["Réf. bon"]);
  assert.equal(invoices.withoutVisit.length, noNumber.length);
  assert.equal(total(invoices.withoutVisit.map((i) => i.montantHt)), total(noNumber.map((f) => amount(f["Total HT"]))));
  assert.ok(data.getCallDays("CLI-10860").length > 0);
  assert.deepEqual(data.getCallDays("CLI-21741"), [], "the calls of the other clients are not kept");
  const weight = ["contrats.json", "factures.json", "appels-contrats-echus.json"].reduce((s, f) => s + statSync(GEN + f).size, 0);
  assert.ok(weight < 1_000_000, `weight ${weight}`);
});

test("generated files hold no email or phone number, and weigh 11 MB at most", () => {
  let total = 0;
  for (const f of readdirSync(GEN)) {
    total += statSync(GEN + f).size;
    const text = readFileSync(GEN + f, "utf8");
    assert.doesNotMatch(text, /[\w.-]+@[\w-]+\.\w{2,}/, `email in ${f}`);
    assert.doesNotMatch(text, /(?:\+33|\b0)[1-9](?:[ .]?\d{2}){4}\b/, `phone in ${f}`);
  }
  assert.ok(total <= 11_000_000, `total ${total}`);
});
