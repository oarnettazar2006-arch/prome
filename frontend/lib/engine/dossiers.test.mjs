// Run from frontend/: node --test lib/engine/dossiers.test.mjs
// The Mac is played by a small local server. Its own tests are in mac/test_dossiers.py.
import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { STAGE_COOKIE, hasStagePass, isOnStage, mayPay, stagePass, withCaller } from "./caller.ts";
import { answer } from "./http.ts";
import { forCaller, limitRate } from "./call/guard.ts";
import { forgetMac, macState, readByMac, transcribeOnMac } from "./call/mac.ts";
import * as files from "./dossiers.ts";

const { findDossiers, keepDossier } = files;

const JOB = { machineId: "EQ-242112", date: "2026-12-01", creneau: "10:00-12:00", symptome: "ne fait plus de glace", gravite: "P1", technicien: "E073", pieces: ["POMPE-FRI-100"] };
const LINK = "/tournee?tech=E073&machine=EQ-242112&date=2026-12-01";
/** Nobody is named: the page of the machine. */
const MACHINE_LINK = "/technicien?machine=EQ-242112&date=2026-12-01";

const realFetch = globalThis.fetch;
let server;
let seen = [];
/** `broken`: the routes that fail. `online`: the site reaches the Mac through the tunnel, and not on the same machine. */
async function playMac(kept = [], { broken = [], online = false } = {}) {
  seen = [];
  server = createServer((req, res) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      const isJson = req.headers["content-type"] === "application/json";
      const body = isJson ? JSON.parse(Buffer.concat(chunks)) : null;
      seen.push({ url: req.url, body, stage: req.headers["x-prome-scene"] });
      if (broken.some((route) => req.url.startsWith(route))) return void res.writeHead(500).end("{}");
      const answer = body ? { ...body, accepteLe: "2026-12-19T13:00:00+00:00" } : req.url === "/sante" ? { ok: true } : { dossiers: kept };
      res.writeHead(body ? 201 : 200, { "content-type": "application/json" }).end(JSON.stringify(answer));
    });
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const local = `http://127.0.0.1:${server.address().port}`;
  if (online) globalThis.fetch = (url, init) => realFetch(String(url).replace("https://mac.test", local), init);
  process.env.PROME_MAC_URL = online ? "https://mac.test" : local;
  process.env.PROME_MAC_SECRET = "s".repeat(40);
}
const filesAsked = () => seen.filter((s) => s.url.startsWith("/dossiers")).length;
const onTheStage = (work) => withCaller({ onStage: true, mayPay: () => false }, work);
const find = (filters = {}) => files.findDossiers(new URLSearchParams(filters));

afterEach(() => {
  globalThis.fetch = realFetch;
  files.forgetFiles?.();
  server?.closeAllConnections();
  server?.close();
  server = undefined;
  for (const name of ["PROME_MAC_URL", "PROME_MAC_SECRET", "PROME_SCENE_KEY"]) delete process.env[name];
  forgetMac();
});

test("an accepted file goes to the Mac as ids, and comes back with the names of the dataset", async () => {
  await playMac();
  const { moteur, dossiers } = await keepDossier({ ...JOB, client: { nom: "invented" } });
  assert.deepEqual(seen[0].body, JOB);
  assert.equal(moteur, "mac");
  assert.equal(dossiers[0].client.nom, "Crêpes & Co Sud 50");
  assert.deepEqual(dossiers[0].technicien, { matricule: "E073", prenom: "Charlotte" });
  assert.equal(dossiers[0].pieces[0].libelle, "Pompe de vidange Frigonord 100");
  assert.equal(dossiers[0].lien, LINK);
});

test("the phone finds its files", async () => {
  await playMac([{ ...JOB, accepteLe: "x" }, { ...JOB, machineId: "EQ-0" }, { ...JOB, machineId: "EQ-116983", date: "2026-12-02", technicien: "E084" }]);
  const machines = async (filters) => (await find(filters)).dossiers.map((d) => d.machine.id);
  // A machine that is not in the dataset is never shown.
  assert.deepEqual(await machines(), ["EQ-242112", "EQ-116983"]);
  assert.deepEqual(await machines({ technicien: "E073" }), ["EQ-242112"]);
  assert.deepEqual(await machines({ machine: "EQ-116983", date: "2026-12-02" }), ["EQ-116983"]);
  assert.deepEqual(await machines({ date: "2026-12-03" }), []);
});

test("however many phones ask, the tunnel carries one request, and a new file shows at once", async () => {
  await playMac([], { online: true });
  for (const technicien of ["E073", "E084", "E085"]) for (let i = 0; i < 10; i++) await find({ technicien });
  assert.equal(filesAsked(), 1);
  // The stage has its own list.
  await onTheStage(() => find());
  assert.equal(filesAsked(), 2);
  await keepDossier(JOB);
  await find();
  assert.equal(filesAsked(), 4);
});

test("what fails for a visitor never takes the Mac away from the stage", async () => {
  await playMac([], { broken: ["/dossiers", "/transcription"], online: true });
  // The files say nothing about the models: nobody loses the Mac.
  await assert.rejects(find(), { message: "mac_injoignable" });
  await assert.rejects(keepDossier(JOB), { message: "mac_injoignable" });
  assert.deepEqual([await macState(), await onTheStage(macState)], ["ready", "ready"]);
  // A voice that fails sets the Mac aside for the public only.
  await assert.rejects(transcribeOnMac(new Uint8Array([1])), { code: "mac_injoignable" });
  assert.deepEqual([await macState(), await onTheStage(macState)], ["away", "ready"]);
});

test("the public has a share of the tunnel, the stage has no limit", async () => {
  await playMac([], { online: true });
  for (let i = 0; i < 70; i++) await readByMac("panne");
  assert.equal(seen.length, 60);
  // The same answer as a busy Mac: true, and never a reason to pay for Claude.
  await assert.rejects(transcribeOnMac(new Uint8Array([1])), { code: "mac_occupe" });
  await assert.rejects(keepDossier(JOB), { message: "mac_occupe", lien: LINK });
  assert.equal(await macState(), "ready");
  for (let i = 0; i < 70; i++) await onTheStage(() => readByMac("panne"));
  assert.equal(seen.filter((s) => s.stage === "1").length, 70);
});

test("a crowd of addresses never gives back the paid answers already used", async () => {
  const visitor = (ip) => new Request("http://x/", { headers: { "x-real-ip": ip } });
  const pay = (ip) => forCaller(visitor(ip), mayPay);
  for (let i = 0; i < 30; i++) assert.equal(pay("7.7.7.7"), true);
  assert.equal(pay("7.7.7.7"), false);
  for (let i = 0; i < 5_100; i++) limitRate(visitor(`10.0.${i >> 8}.${i & 255}`), "crowd", 5);
  assert.equal(pay("7.7.7.7"), false);
});

test("Mac off: the route says it, and gives the link that works without it", async () => {
  await assert.rejects(keepDossier(JOB), { message: "mac_injoignable", lien: LINK });
  await assert.rejects(findDossiers(new URLSearchParams({ machine: "EQ-242112", date: "2026-12-01" })), { lien: MACHINE_LINK });
  await assert.rejects(findDossiers(new URLSearchParams()), { lien: null });
});

test("nothing unknown is kept", async () => {
  await playMac();
  for (const change of [
    { machineId: "EQ-0" },
    { machineId: undefined },
    { date: "demain" },
    { date: "2026-13-45" },
    { creneau: "ce soir" },
    { gravite: "P9" },
    { technicien: "E999" },
    { pieces: ["RIEN-100"] },
    { pieces: ["POMPE-FRI-100", "POMPE-FRI-100", "POMPE-FRI-100", "POMPE-FRI-100"] },
    { symptome: { $ne: null } },
  ])
    await assert.rejects(keepDossier({ ...JOB, ...change }), { code: "entree_invalide" }, JSON.stringify(change));
  for (const body of [null, "x", []]) await assert.rejects(keepDossier(body), { code: "entree_invalide" });
  assert.equal(seen.length, 0);
  // The only free text is cut short.
  const { dossiers } = await keepDossier({ ...JOB, symptome: " a\n".repeat(400) });
  assert.ok(dossiers[0].symptome.length <= 120);
});

// ---------- the stage computer ----------

const from = (cookie) => new Request("http://x/", { headers: { ...(cookie && { cookie }), "x-real-ip": "9.9.9.9" } });

test("the key of the stage: one cookie that never holds it, and nobody without a key on the server", () => {
  assert.equal(stagePass(""), null);
  assert.equal(hasStagePass(from(`${STAGE_COOKIE}=`)), false);
  process.env.PROME_SCENE_KEY = "short";
  assert.equal(stagePass("short"), null);
  process.env.PROME_SCENE_KEY = "k".repeat(32);
  assert.equal(stagePass("k".repeat(31)), null);
  const pass = stagePass("k".repeat(32));
  assert.ok(pass && !pass.includes("kkkk"));
  assert.equal(hasStagePass(from(`other=1; ${STAGE_COOKIE}=${pass}`)), true);
  assert.equal(hasStagePass(from(`${STAGE_COOKIE}=${"0".repeat(64)}`)), false);
  assert.equal(hasStagePass(from()), false);
});

test("the Mac knows the stage computer, and the public cannot say it is", async () => {
  await playMac();
  process.env.PROME_SCENE_KEY = "k".repeat(32);
  const onStage = from(`${STAGE_COOKIE}=${stagePass("k".repeat(32))}`);
  await forCaller(onStage, macState);
  await forCaller(from(), macState);
  const forged = new Request("http://x/", { headers: { "x-prome-scene": "1" } });
  await forCaller(forged, () => findDossiers(new URLSearchParams()));
  assert.deepEqual(seen.map((s) => s.stage), ["1", undefined, undefined]);
  // Every JSON route goes through `answer`: the proposals of the stage use its own line too.
  const ask = (cookie) =>
    answer(
      new Request("http://x/", { method: "POST", body: "{}", headers: { ...(cookie && { cookie }), "x-real-ip": "8.8.8.8" } }),
      { kind: "line test", perMinute: 10 },
      async () => ({ onStage: isOnStage() }),
    ).then((r) => r.json());
  assert.deepEqual([await ask(onStage.headers.get("cookie")), await ask()], [{ onStage: true }, { onStage: false }]);
  // The stage is never stopped by the limits of the room.
  for (let i = 0; i < 5; i++) limitRate(onStage, "stage test", 1, 0);
  limitRate(from(), "stage test", 1, 0);
  assert.throws(() => limitRate(from(), "stage test", 1, 0), { code: "trop_de_demandes" });
});
