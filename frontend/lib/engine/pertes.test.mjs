// Run: npm --prefix frontend run test:engine   (node --test, no library)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as data from "../data/index.ts";
import { answerText } from "./call/index.ts";
import { TARIFS, contractOf, labour, owed, partsPrice, sameAmount } from "./billing.ts";
import { LIGNES_MAX, OBJECTIF, answerLosses, countLosses, pertes } from "./pertes.ts";

const DOCS = fileURLToPath(new URL("../../../data/documents/", import.meta.url));
const doc = (name) => readFileSync(DOCS + name, "utf8");

const input = () => ({
  visits: data.getAllVisits(),
  contracts: data.getContracts(),
  invoices: data.getInvoices(),
  contractOfMachine: (id) => data.getMachine(id)?.contratId ?? null,
  price: (ref) => data.getPart(ref)?.prixVenteHt ?? null,
  callDays: data.getCallDays,
});
const real = countLosses(input());
const sum = (lines) => lines.reduce((s, l) => s + l.amount, 0);
const leak = (answer, id) => answer.fuites.find((f) => f.id === id);

test("the same figures as a separate count made from the raw files", () => {
  // Counted apart by another program, in another language, straight from data/. Both give these figures.
  const p = pertes();
  assert.deepEqual(
    p.fuites.map((f) => [f.id, f.nombre, f.montant]),
    [
      ["deplacements_retour", 5560, 425650],
      ["main_oeuvre_retour", 1448, 165778],
      ["jamais_facture", 472, 96310],
      ["contrats_echus", 223, 118858],
    ],
  );
  assert.equal(p.total.montant, 806596);
  assert.equal(p.total.montant, p.fuites.reduce((s, f) => s + f.montant, 0));
  assert.equal(p.partRetours.montant, 425650 + 165778);
  assert.deepEqual(leak(p, "contrats_echus").details.map((d) => d.montant), [306260, 233749, -114891]);
});

test("the prices and the rules are those of the two documents", () => {
  const prices = doc("grille_tarifaire_2026.md");
  const row = (name) => [...prices.split("\n").find((l) => l.startsWith(`| ${name}`)).matchAll(/(\d+) €/g)].map((m) => Number(m[1]));
  const ours = (key) => [TARIFS.Gennevilliers[key], TARIFS.Vénissieux[key]];
  assert.deepEqual(row("Déplacement"), ours("deplacement"));
  assert.deepEqual(row("Main-d'œuvre"), ours("heure"));
  assert.deepEqual(row("Contrôle d'étanchéité"), ours("controle"));
  const rules = doc("conditions_contrats_2026.md").replace(/\s+/g, " ");
  assert.match(rules, /le déplacement du retour n'est jamais refacturé/);
  assert.match(rules, /La main-d'œuvre du retour n'est facturée qu'aux clients hors contrat/);
  assert.match(rules, /pas facturé six semaines après l'intervention ne l'est plus jamais/);
  assert.match(doc("cr_codir_2026-11-19.md"), /1 M€ de résultat par an/);
  assert.equal(OBJECTIF, 1_000_000);
});

test("the rule of the count finds the exact amount of the real invoices", () => {
  const { controle } = pertes();
  assert.equal(controle.factures, 35002);
  const [paris, lyon] = controle.parSite;
  assert.ok(paris.taux > 0.99, `Paris ${paris.taux}`);
  assert.ok(lyon.taux > 0.9, `Lyon ${lyon.taux}`);
});

test("the travel of a return is never invoiced: read on the invoices of both sites", () => {
  const { amounts } = real.matched;
  let read = 0;
  let withTravel = 0;
  for (const v of data.getAllVisits()) {
    if (v.type !== "revisite" || v.statut !== "terminee" || !amounts.has(v.id)) continue;
    read++;
    const travel = TARIFS[v.site].deplacement;
    const rest = partsPrice(v, real.files);
    if ([rest, rest + labour(v)].some((r) => sameAmount(amounts.get(v.id), travel + r))) withTravel++;
  }
  assert.ok(read > 8000, String(read));
  assert.equal(withTravel, 1);
  // The only one is taken out of the count.
  assert.equal(real.paidAnyway.travel.length, 1);
  assert.equal(real.travel.length, real.returns.length - 1);
});

test("no euro is counted twice", () => {
  const ids = (lines) => new Set(lines.map((l) => l.visit.id));
  const lost = ids(real.lost);
  // A return under contract owes no labour, so it is in leak 3 for its parts only, never for its labour.
  for (const { visit } of real.offered) {
    const { formule } = contractOf(visit, real.files);
    assert.equal(owed(visit, formule, real.files), formule === "Premium" ? 0 : partsPrice(visit, real.files));
  }
  for (const list of [real.lost, real.stillPossible]) for (const { visit } of list) assert.ok(!real.matched.amounts.has(visit.id), visit.id);
  for (const { visit } of real.stillPossible) assert.ok(!lost.has(visit.id));
  // The visits of a client whose contract ended: what leak 3 counts above the price under contract is taken out of leak 4.
  let shared = 0;
  for (const { contract, surplus } of real.ended) {
    for (const { visit, amount } of surplus) {
      assert.ok(visit.date > contract.fin);
      if (!lost.has(visit.id)) continue;
      shared++;
      assert.ok(sameAmount(amount, owed(visit, null, real.files) - owed(visit, contract.formule, real.files)));
    }
  }
  assert.ok(shared > 0);
});

test("a machine under contract is not an unpaid visit, even when the number of the contract is missing on the visit", () => {
  const missing = data.getAllVisits().filter((v) => v.site === "Gennevilliers" && !v.contratId && v.machineId && contractOf(v, real.files));
  assert.ok(missing.length > 1000);
  const { byVisit } = data.getInvoices();
  const invoiced = missing.filter((v) => byVisit.has(v.id));
  const finds = (formuleOf) => invoiced.filter((v) => sameAmount(owed(v, formuleOf(v), real.files), byVisit.get(v.id))).length;
  assert.ok(finds((v) => contractOf(v, real.files).formule) / invoiced.length > 0.98);
  assert.equal(finds(() => null), 0);
});

test("nobody signed again: one contract by client, and no yearly invoice after the end", () => {
  const contracts = data.getContracts();
  assert.equal(new Set(contracts.map((c) => c.clientId)).size, contracts.length);
  assert.deepEqual(real.signedAgain, []);
  for (const { contract } of real.ended)
    for (const other of data.getClient(contract.clientId).memeSiret) assert.equal(data.getClient(other).sousContrat, false, contract.id);
});

// ---------- a small company, written here ----------

const visit = (id, over) => ({
  id, site: "Gennevilliers", clientId: "C1", machineId: "M1", type: "depannage", statut: "terminee", date: "2026-03-02",
  dureeMin: 61, contratId: null, pieces: [], ...over,
});
const contract = (over) => ({
  id: "CT1", clientId: "C1", formule: "Confort", debut: "2024-01-01", reconduction: "expresse", prixAnnuelHt: 730,
  nbMachines: 1, fin: null, statut: "actif", dernierRenouvellement: "2026-02-01", ...over,
});
const small = ({ visits = [], contracts = [], byVisit = {}, withoutVisit = [], calls = {} }) => ({
  visits,
  contracts,
  invoices: { byVisit: new Map(Object.entries(byVisit)), withoutVisit, contracts: [] },
  contractOfMachine: (id) => (id === "M1" ? "CT1" : null),
  price: () => 10,
  callDays: (id) => calls[id] ?? [],
});

test("a small company: every amount follows the files, nothing is written in advance", () => {
  const visits = [
    visit("A", {}), // 61 min: 1 h 30. 79 + 138.
    visit("B", { type: "revisite", pieces: [{ ref: "X", quantite: 2, origine: "magasin" }] }), // 138 + 20
    visit("C", { statut: "client_absent" }), // 79
    visit("D", { statut: "annulee" }),
    visit("E", { type: "preventive" }),
    visit("F", { date: "2026-10-20" }), // still possible on 2026-12-01: six weeks end that day
    visit("G", { date: "2026-10-19" }), // one day too late
  ];
  const free = countLosses(small({ visits }));
  assert.equal(sum(free.travel), 79);
  assert.equal(sum(free.offered), 0);
  assert.deepEqual(free.lost.map((l) => [l.visit.id, l.amount]), [["A", 217], ["B", 158], ["C", 79], ["G", 217]]);
  assert.deepEqual(free.stillPossible.map((l) => l.visit.id), ["F"]);

  const covered = countLosses(small({ visits, contracts: [contract()] }));
  assert.deepEqual(covered.lost.map((l) => [l.visit.id, l.amount]), [["B", 20]]);
  assert.equal(sum(covered.offered), 138);
  // Labour invoiced in spite of the contract: the money came in.
  assert.equal(sum(countLosses(small({ visits, contracts: [contract()], byVisit: { B: 158 } })).offered), 0);
  // A machine outside of the contract.
  assert.equal(sum(countLosses(small({ visits: [visit("A", { machineId: "M2" })], contracts: [contract()] })).lost), 217);
});

test("a small company: an ended contract counts its days, minus what the client owes without it", () => {
  const ended = contract({ statut: "échu non renouvelé", fin: "2026-02-28", dernierRenouvellement: null });
  const { ended: none } = countLosses(small({ contracts: [ended] }));
  assert.equal(none[0].missed, 2 * 275); // 730 € a year is 2 € a day, from 2026-03-01 to 2026-11-30
  const paid = countLosses(small({ contracts: [ended], visits: [visit("A", {})], byVisit: { A: 217 } }));
  assert.equal(sum(paid.ended[0].surplus), 217);
  const unpaid = countLosses(small({ contracts: [ended], visits: [visit("A", {})] }));
  assert.equal(sum(unpaid.ended[0].surplus), 217);
  assert.equal(sum(unpaid.lost), 217);
  // Ended before the period: the whole year, and not one day more.
  assert.equal(countLosses(small({ contracts: [{ ...ended, fin: "2025-01-31" }] })).ended[0].missed, 730);
});

test("a Lyon invoice without a number goes to one visit, and only one", () => {
  const lyon = (id, date) => visit(id, { site: "Vénissieux", date, dureeMin: 60, machineId: "M2" }); // 69 + 86
  const visits = [lyon("L1", "2026-03-02"), lyon("L2", "2026-03-10")];
  const one = countLosses(small({ visits, withoutVisit: [{ clientId: "C1", date: "2026-03-12", montantHt: 155 }] }));
  assert.deepEqual(one.lost.map((l) => l.visit.id), ["L1"]);
  const other = countLosses(small({ visits, withoutVisit: [{ clientId: "C2", date: "2026-03-12", montantHt: 155 }] }));
  assert.equal(other.lost.length, 2);
  assert.equal(other.matched.alone, 1);
});

// ---------- the answer ----------

test("what to do on Monday: 20 lines at most, the largest first, every line still possible", () => {
  const { aFaireLundi, dateReference } = pertes();
  const { visitesAFacturer, contratsAReproposer, contratsARenouveler } = aFaireLundi;
  assert.deepEqual(Object.keys(aFaireLundi), ["visitesAFacturer", "contratsAReproposer", "contratsARenouveler"]);
  for (const [list, amount] of [[visitesAFacturer, "montantHt"], [contratsAReproposer, "prixAnnuelHt"], [contratsARenouveler, "prixAnnuelHt"]]) {
    assert.equal(list.lignes.length, LIGNES_MAX);
    assert.ok(list.nombre > LIGNES_MAX && list.montant > 0);
    const amounts = list.lignes.map((l) => l[amount]);
    assert.deepEqual(amounts, [...amounts].sort((a, b) => b - a));
    for (const { client } of list.lignes) assert.equal(data.getClient(client.id).nom, client.nom);
  }
  for (const l of visitesAFacturer.lignes) assert.ok(l.dateLimite >= dateReference && l.date < dateReference, l.visite);
  for (const l of contratsAReproposer.lignes) {
    assert.ok(l.appels > 0 && l.dernierAppel > l.depuis, l.contrat);
    assert.equal(data.getClient(l.client.id).sousContrat, false);
  }
  for (const l of contratsARenouveler.lignes) assert.ok(l.proposerAvant < l.echeance && l.echeance < "2027-03-01", l.contrat);
});

test("the end of a month, one month before: never a date that does not exist", () => {
  const signed = contract({ debut: "2025-04-01", dernierRenouvellement: null });
  const february = { ...signed, id: "CT2", clientId: "C2", debut: "2024-03-01", dernierRenouvellement: "2026-03-01" };
  const { contratsARenouveler } = answerLosses(small({ contracts: [{ ...signed, debut: "2026-01-01" }, february] }), () => null).aFaireLundi;
  assert.deepEqual(contratsARenouveler.lignes.map((l) => [l.echeance, l.proposerAvant]), [["2026-12-31", "2026-11-30"], ["2027-02-28", "2027-01-28"]]);
});

test("the words: losses and never a gain, a limit for each leak, no person named", () => {
  const p = pertes();
  const text = JSON.stringify(p);
  assert.match(p.avertissement, /pertes constatées/);
  assert.match(p.avertissement, /pas ce que Prome rapporte/);
  assert.match(p.avertissement, /pas une part du million/);
  for (const f of p.fuites) {
    assert.ok(f.formule.length > 40 && f.limite.length > 40 && f.source.length > 0, f.id);
    assert.match(f.limite, /marge/);
    assert.ok(["aujourdhui", "prevu"].includes(f.premierPas.etat));
  }
  assert.doesNotMatch(text, /fait gagner|récupérés|[—–]/);
  assert.doesNotMatch(text, /"(technicien|matricule|initiales)"|\bE\d{3}\b/);
  assert.ok(text.length < 40_000, `${text.length} characters`);
});

test("a client whose contract ended calls: the person on the phone sees it, and nobody else does", async () => {
  const call = (texte) => answerText(texte, { live: true });
  const ended = await call("Bonjour, c'est Épicerie Nomade à Massy, notre cellule de refroidissement ne refroidit plus du tout.");
  assert.equal(ended.fiche.client?.id, "CLI-10860");
  assert.deepEqual(ended.contratEchu, { depuis: "2024-12-31", formule: "Premium", prixAnnuelHt: 3250 });
  const never = await call("Bonjour, c'est Crêpes et Co à Nanterre, ma machine à glaçons ne fait plus de glace.");
  assert.equal(never.fiche.client?.id, "CLI-21741");
  assert.ok(!("contratEchu" in never));
  assert.ok(!("contratEchu" in (await call("Bonjour, ma vitrine est en panne."))));
});
