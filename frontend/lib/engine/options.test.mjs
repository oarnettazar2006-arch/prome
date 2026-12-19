// Run: npm --prefix frontend run test:engine
import test from "node:test";
import assert from "node:assert/strict";
import * as data from "../data/index.ts";
import { buildOptions, breakdownsLast12Months } from "./options.ts";
import { chooseTechnician } from "./technician.ts";
import { proposer, checkRequest } from "./propositions.ts";

const FICHE = {
  client: null,
  machine: { id: "EQ-242112", type: null, marque: null },
  symptome: "la machine à glaçons ne fait plus de glace",
};
const FORBIDDEN = /%|réussi|succès|taux|mieux|score|meilleur|garanti|fiable/i;
const SLOTS = ["08:00-10:00", "10:00-12:00", "13:30-15:30", "15:30-17:30", undefined];
const DATES = ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"];

test("options: filters, one advised card equal to technicien, no success words, on every date, site and slot", () => {
  const parts = [
    { ref: "ELECV-FRI-100", libelle: "Électrovanne", score: 0.5 },
    { ref: "POMPE-FRI-100", libelle: "Pompe", score: 0.3 },
    { ref: "ELECV-FRI-114", libelle: "Autre électrovanne", score: 0.1 },
  ];
  let n = 0;
  for (const date of DATES) {
    for (const site of ["Gennevilliers", "Vénissieux"]) {
      for (const creneau of SLOTS) {
        const { choice } = chooseTechnician({ site, date, creneau, parts, recurrent: false });
        if (!choice) continue;
        const opts = buildOptions({
          site, date, creneau, machineId: "EQ-242112", machineType: "Machine à glaçons", parts,
          conseille: choice.matricule, raisonsConseille: choice.raisons,
        });
        n++;
        assert.ok(opts.length >= 1 && opts.length <= 3);
        assert.equal(opts.filter((o) => o.conseille).length, 1);
        assert.equal(opts[0].conseille, true);
        assert.equal(opts[0].techniciens[0].matricule, choice.matricule);
        const people = opts.flatMap((o) => o.techniciens.map((t) => t.matricule));
        assert.equal(new Set(people).size, people.length, "one card per person");
        const booked = new Set(
          creneau ? data.getPlannedVisits(date).filter((p) => p.creneau === creneau).map((p) => p.technicien) : [],
        );
        for (const o of opts) {
          assert.ok(["piece_a_bord", "habitude", "niveau", "charge"].includes(o.type));
          assert.equal(o.limite, null);
          assert.ok(o.raisons.length >= 2);
          for (const r of o.raisons) assert.doesNotMatch(r, FORBIDDEN);
          for (const t of o.techniciens) {
            const tech = data.getTechnicians().find((x) => x.matricule === t.matricule);
            assert.equal(tech.site, site, "same site");
            assert.ok(data.isWorking(t.matricule, date), "present");
            assert.ok(!booked.has(t.matricule), "free on the slot");
          }
        }
        if (opts.some((o) => o.type === "niveau")) {
          const lvl = opts.find((o) => o.type === "niveau").techniciens[0].matricule;
          assert.equal(data.getTechnicians().find((x) => x.matricule === lvl).niveau, "senior");
        }
      }
    }
  }
  assert.ok(n > 20, "many combinations were checked");
});

test("options: habit counts finished breakdowns of the 12 months before, never the day itself", () => {
  const a = breakdownsLast12Months("Machine à glaçons", "2026-12-01");
  const b = breakdownsLast12Months("Machine à glaçons", "2025-12-01");
  assert.equal(a.get("E064"), 43);
  assert.ok([...b.values()].every((v) => v >= 0));
  assert.equal(breakdownsLast12Months("Type inconnu", "2026-12-01").size, 0);
});

test("options: EQ-242112 real answer, the advised card first, habit stated as a fact", () => {
  const res = proposer(checkRequest({ fiche: FICHE, creneau: "10:00-12:00" }));
  assert.equal(res.options[0].techniciens[0].matricule, res.technicien.matricule);
  assert.equal(res.options[0].conseille, true);
  const habit = res.options.find((o) => o.type === "habitude");
  assert.match(habit.raisons[0], /^\d+ dépannages? terminés? sur ce type de machine/);
  assert.deepEqual(proposer(checkRequest({ fiche: { client: null, machine: null, symptome: null } })).options, []);
});

test("options: between equal seniors, the one who already came to this machine, and no « 0 visite »", () => {
  const res = proposer(checkRequest({ fiche: FICHE, creneau: "10:00-12:00" }));
  const level = res.options.find((o) => o.type === "niveau");
  const who = level.techniciens[0].matricule;
  const came = data
    .getVisitsOfMachine("EQ-242112")
    .some((v) => v.technicien === who && v.date < "2026-12-01" && !/client absent/i.test(v.compteRendu ?? ""));
  assert.ok(came, "a senior who already came and could work on the machine");
  assert.ok(level.raisons.includes("A déjà fait une visite sur cette machine"));
  for (const o of res.options) for (const r of o.raisons) assert.doesNotMatch(r, /^0 visite/);
});
