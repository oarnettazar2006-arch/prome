// Run from frontend/: node --test lib/client/client.test.mjs
// The microphone, the browser's recognition and the routes are played here, and the clock is ours.
// The real microphone is tried in Chrome (docs/CLIENT.md).
import test, { mock } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkLessons } from "../engine/learning/correction.ts";
import { VOICE_SECONDS } from "../engine/readers.ts";
import { reportFromText } from "../engine/report/index.ts";
import { MAX_LESSONS, MAX_LESSONS_BYTES, keepLesson, lessonsToSend, readable } from "./lessons.ts";
import { VoiceMachine } from "./machine.ts";
import { chooseVoice, sentences } from "./reading.ts";
import { choosePart } from "./report.ts";
import {
  Fault,
  LIVE_EVERY_MS,
  PUBLIC_VOICE_S,
  browserTakesOver,
  cutText,
  macListens,
  microphoneFault,
  recognitionFault,
  textOfResults,
} from "./voice.ts";

// ---------- a small stage ----------

const settle = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};
const said = (transcription, more = {}) => ({ moteur: "mac", moteurDetail: "regles", transcription, fiche: { symptome: transcription }, ...more });
const sound = (name) => ({ size: 1, name });

/** One call with a fake clock. `answer(content, options)` plays the route. */
function stage(t, { mac = true, recognition = true, answer, next, live = true, micro, engine = {} } = {}) {
  let time = 0;
  mock.timers.enable({ apis: ["setTimeout"] });
  t.after(() => mock.timers.reset());
  const s = { sent: [], micOpen: 0, hearing: 0, recognizer: null, ended: null, states: [], mac };
  const devices = {
    now: () => time,
    async record(on) {
      if (micro) await micro;
      s.micOpen++;
      s.ended = on.ended;
      let open = true;
      const close = () => {
        if (open) s.micOpen--;
        open = false;
      };
      return { audio: () => sound(`0-${time}`), cancel: close, stop: async () => (close(), sound(`0-${time}`)) };
    },
    recognize(on) {
      if (!recognition) return null;
      s.hearing++;
      let words = "";
      let open = true;
      const close = () => {
        if (open) s.hearing--;
        open = false;
      };
      s.recognizer = { say: (w) => on.text((words = w)), fail: (code) => on.failed(new Fault(code)), last: null };
      on.open();
      return { cancel: close, stop: async () => (close(), s.recognizer.last ?? words) };
    },
  };
  const job = {
    live,
    next,
    engine: async () => {
      if (s.mac === null) throw new Fault("reseau");
      return { moteur: s.mac ? "mac" : "cloud", moteurDetail: s.mac ? "modele_local" : "regles", macJoignable: s.mac, ...engine };
    },
    send: async (content, options) => {
      s.sent.push({ at: time, live: options.live, ...content, previous: options.previous });
      return answer(content, options, s.sent.length);
    },
  };
  s.call = new VoiceMachine(job, devices);
  s.call.subscribe(() => s.states.push(s.call.getState().etat));
  s.pass = async (ms, step = 500) => {
    for (let left = ms; left > 0; left -= step) {
      time += Math.min(step, left);
      mock.timers.tick(Math.min(step, left));
      await settle();
    }
  };
  s.state = () => s.call.getState();
  return s;
}
const later = () => {
  let resolve, reject;
  const promise = new Promise((a, b) => ([resolve, reject] = [a, b]));
  return { promise, resolve, reject };
};

// ---------- the call on the Mac ----------

test("a whole call on the Mac: live every 3 s with the last form, then the final call and the proposals", async (t) => {
  const s = stage(t, {
    answer: async (_, { live }) => said(live ? "Bonjour, c'est Crêpes" : "Bonjour, c'est Crêpes et Co", { moteurDetail: live ? "regles" : "modele_local" }),
    next: async (call) => ({ pieces: [call.transcription] }),
  });
  s.call.decrocher();
  await settle();
  assert.deepEqual([s.state().etat, s.state().ecoute, s.micOpen], ["ecoute", "mac", 1]);
  await s.pass(7000);
  assert.deepEqual(s.sent.map((r) => [r.at, r.live]), [[3000, true], [6000, true]]);
  assert.equal(s.sent[0].previous, null);
  assert.equal(s.sent[1].previous.fiche.symptome, "Bonjour, c'est Crêpes");
  assert.equal(s.state().texte, "Bonjour, c'est Crêpes");

  s.call.raccrocher();
  assert.equal(s.state().etat, "calcul");
  await settle();
  assert.equal(s.micOpen, 0, "microphone off as soon as the person hangs up");
  const { etat, reponse, suite, moteur, moteurDetail, incomplet, erreur } = s.state();
  assert.deepEqual([etat, moteur, moteurDetail, incomplet, erreur], ["pret", "mac", "modele_local", false, null]);
  assert.equal(reponse.transcription, "Bonjour, c'est Crêpes et Co");
  assert.deepEqual(suite, { pieces: ["Bonjour, c'est Crêpes et Co"] });
  assert.deepEqual([s.sent.at(-1).live, s.sent.at(-1).previous], [false, null]);
});

test("one request at a time: a slow answer delays the next request", async (t) => {
  const slow = later();
  const s = stage(t, { answer: (_, o, n) => (n === 1 ? slow.promise : said("plus tard")) });
  s.call.decrocher();
  await s.pass(9000);
  assert.equal(s.sent.length, 1);
  slow.resolve(said("premier"));
  await settle();
  await s.pass(500);
  assert.equal(s.sent.length, 2);
});

test("a late answer never replaces the final one", async (t) => {
  const slow = later();
  const s = stage(t, { answer: (_, { live }) => (live ? slow.promise : said("la fin")) });
  s.call.decrocher();
  await s.pass(3500);
  s.call.raccrocher();
  await settle();
  slow.resolve(said("en retard"));
  await settle();
  assert.deepEqual([s.state().etat, s.state().texte, s.state().reponse.transcription], ["pret", "la fin", "la fin"]);
});

test("the durations are measured from the hang up", async (t) => {
  const form = later();
  const proposals = later();
  const s = stage(t, { answer: () => form.promise, next: () => proposals.promise });
  s.call.decrocher();
  await s.pass(2000);
  s.call.raccrocher();
  await s.pass(1500);
  form.resolve(said("ok"));
  await settle();
  assert.deepEqual([s.state().etat, s.state().dureeReponseMs, s.state().dureeMs], ["calcul", 1500, null]);
  await s.pass(500);
  proposals.resolve({});
  await settle();
  assert.deepEqual([s.state().etat, s.state().dureeReponseMs, s.state().dureeMs], ["pret", 1500, 2000]);
});

test("the proposals fail: the form stays on screen, with the reason", async (t) => {
  const s = stage(t, { answer: async () => said("ok"), next: async () => Promise.reject(new Fault("delai")) });
  s.call.envoyerTexte("Allô");
  await settle();
  assert.deepEqual([s.state().etat, s.state().reponse.transcription, s.state().suite, s.state().erreur.code], ["pret", "ok", null, "delai"]);
});

// ---------- without the Mac ----------

test("the Mac is known to be off: the browser listens from the first word, and its text is sent", async (t) => {
  const s = stage(t, { mac: false, answer: async ({ texte }) => said(texte, { moteur: "cloud" }) });
  await s.call.askEngine();
  assert.equal(s.state().moteur, "cloud");
  s.call.decrocher();
  assert.deepEqual([s.state().ecoute, s.hearing], ["navigateur", 1], "started inside the click: an iPhone asks for it");
  s.recognizer.say("Bonjour c'est Crêpes");
  assert.equal(s.state().texte, "Bonjour c'est Crêpes");
  await s.pass(6500);
  assert.equal(s.sent.length, 1, "the same words are not sent twice");
  s.recognizer.last = "Bonjour c'est Crêpes et Co à Nanterre";
  s.call.raccrocher();
  await settle();
  assert.deepEqual([s.state().etat, s.hearing, s.micOpen], ["pret", 0, 0]);
  assert.equal(s.sent.at(-1).texte, "Bonjour c'est Crêpes et Co à Nanterre");
});

test("nothing known about the Mac: the sound is kept, then the browser takes over at once", async (t) => {
  const s = stage(t, { mac: false, answer: async ({ texte }) => said(texte) });
  s.call.decrocher();
  await settle();
  assert.deepEqual([s.state().ecoute, s.micOpen, s.hearing, s.state().incomplet], ["navigateur", 0, 1, false]);
});

for (const code of ["mac_injoignable", "mac_occupe"]) {
  test(`${code} during the call: the browser takes over, the words of the Mac stay in front`, async (t) => {
    const s = stage(t, {
      answer: async (content, _, n) => {
        if (n === 1) return said("Bonjour, c'est Crêpes et Co.");
        if ("audio" in content) throw new Fault(code);
        return said(content.texte, { moteur: "cloud" });
      },
    });
    s.call.decrocher();
    await s.pass(6500);
    assert.deepEqual([s.state().ecoute, s.micOpen, s.hearing, s.state().incomplet], ["navigateur", 0, 1, true]);
    s.recognizer.say("la machine à glaçons ne marche plus");
    s.call.raccrocher();
    await settle();
    assert.equal(s.sent.at(-1).texte, "Bonjour, c'est Crêpes et Co. la machine à glaçons ne marche plus");
    assert.deepEqual([s.state().etat, s.state().moteur, s.state().incomplet], ["pret", "cloud", true]);
  });
}

test("the Mac comes back during the call: the sound it had missed is read, no word is lost", async (t) => {
  const s = stage(t, {
    answer: async (content, _, n) => {
      if (n === 1) return said("Bonjour,");
      if (n === 2) throw new Fault("mac_occupe");
      return said("audio" in content ? "Bonjour, c'est Crêpes et Co" : content.texte);
    },
  });
  s.call.decrocher();
  await s.pass(6500);
  s.recognizer.say("plus de glace");
  assert.deepEqual([s.state().texte, s.state().incomplet], ["Bonjour, plus de glace", true]);
  await s.pass(7000);
  assert.equal(s.sent.filter((r) => r.audio?.name === "0-6000").length, 2);
  assert.deepEqual([s.state().texte, s.state().incomplet, s.state().ecoute], ["Bonjour, c'est Crêpes et Co plus de glace", false, "navigateur"]);
});

test("the Mac stops on the final call: the words written during the call are sent", async (t) => {
  const s = stage(t, {
    answer: async (content, { live }) => {
      if (!live && "audio" in content) throw new Fault("mac_injoignable");
      return said(content.texte ?? "Crêpes et Co à Nanterre");
    },
  });
  s.call.decrocher();
  await s.pass(5000);
  s.call.raccrocher();
  await settle();
  assert.equal(s.sent.at(-1).texte, "Crêpes et Co à Nanterre");
  assert.deepEqual([s.state().etat, s.state().incomplet], ["pret", true], "two seconds of voice were not read");
});

test("the Mac stops before any word was written: the reason is told, and the next call goes to the browser", async (t) => {
  const s = stage(t, { answer: async () => Promise.reject(new Fault("mac_injoignable")) });
  s.call.decrocher();
  await s.pass(1000);
  s.call.raccrocher();
  await settle();
  assert.deepEqual([s.state().etat, s.state().erreur.code], ["erreur", "mac_perdu"]);
  s.call.decrocher();
  assert.equal(s.state().ecoute, "navigateur");
});

test("a browser that cannot listen says it, and a typed call still works", async (t) => {
  const s = stage(t, { mac: false, recognition: false, answer: async ({ texte }) => said(texte) });
  await s.call.askEngine();
  s.call.decrocher();
  assert.deepEqual([s.state().etat, s.state().erreur.code, s.micOpen], ["erreur", "navigateur_sans_ecoute", 0]);
  s.call.envoyerTexte("Crêpes et Co à Nanterre");
  await settle();
  assert.deepEqual([s.state().etat, s.state().ecoute, s.state().erreur], ["pret", null, null]);
});

test("a browser that cannot listen, and the Mac stops in the middle: the words stay, to be finished by hand", async (t) => {
  const s = stage(t, { recognition: false, answer: async (_, o, n) => (n === 1 ? said("Bonjour") : Promise.reject(new Fault("mac_injoignable"))) });
  s.call.decrocher();
  await s.pass(6500);
  assert.deepEqual([s.state().etat, s.state().erreur.code, s.state().texte, s.micOpen], ["erreur", "navigateur_sans_ecoute", "Bonjour", 0]);
});

test("the route of the Mac does not answer: the browser listens", async (t) => {
  const s = stage(t, { mac: null, answer: async ({ texte }) => said(texte) });
  s.call.decrocher();
  await settle();
  assert.equal(s.state().ecoute, "navigateur");
});

// ---------- the microphone always goes off ----------

/** Seconds of listening before the call stops by itself, and what the screen can say. */
async function untilItStops(s) {
  s.call.decrocher();
  await settle();
  let seconds = 0;
  while (s.state().etat === "ecoute" && seconds < 200) {
    s.recognizer?.say("allô");
    await s.pass(1000);
    seconds++;
  }
  return [seconds, s.state().arretAutomatique, s.state().arretMessage];
}

test("the voice reaches the limit: the call stops a little before, says why, and nothing is lost", async (t) => {
  const s = stage(t, { engine: { voixMaxS: 45 }, answer: async () => said("tout ce qui a été dit") });
  const [seconds, why, sentence] = await untilItStops(s);
  assert.deepEqual([seconds, why], [43, "duree"]);
  assert.match(sentence, /45 secondes/);
  assert.deepEqual([s.state().etat, s.state().incomplet, s.micOpen], ["pret", false, 0]);
  assert.equal(s.sent.at(-1).audio.name, "0-43000", "all the sound goes with the last request");
  s.call.recommencer();
  assert.deepEqual([s.state().arretAutomatique, s.state().arretMessage], [null, null]);
});

test("the stage computer, and the browser, listen for two minutes", async (t) => {
  const onStage = stage(t, { engine: { voixMaxS: 120 }, answer: async () => said("ok") });
  assert.deepEqual((await untilItStops(onStage)).slice(0, 2), [118, "duree"]);
  mock.timers.reset();
  const inBrowser = stage(t, { mac: false, engine: { voixMaxS: 45 }, answer: async () => said("ok") });
  const [seconds, why, sentence] = await untilItStops(inBrowser);
  assert.deepEqual([seconds, why, inBrowser.hearing], [118, "duree", 0]);
  assert.match(sentence, /2 minutes/);
});

test("the Mac says nothing about its limit: the shorter one counts", async (t) => {
  const s = stage(t, { answer: async () => said("ok") });
  assert.equal((await untilItStops(s))[0], PUBLIC_VOICE_S - 2);
});

test("the limits written here are those of the Mac", () => {
  const python = readFileSync(new URL("../../../mac/app.py", import.meta.url), "utf8");
  const engine = readFileSync(new URL("../../../mac/engine.py", import.meta.url), "utf8");
  assert.equal(VOICE_SECONDS.public, Number(/"public": \((\d+)/.exec(python)[1]));
  assert.match(python, /"stage": \(MAX_SECONDS/);
  assert.equal(VOICE_SECONDS.stage, Number(/^MAX_SECONDS = (\d+)/m.exec(engine)[1]));
  assert.equal(PUBLIC_VOICE_S, VOICE_SECONDS.public);
});

test("the Mac is kept for the stage: a visitor is heard by the browser, from the first word", async (t) => {
  const engine = { moteur: "cloud", moteurDetail: "regles", macJoignable: true, macOccupe: true };
  const s = stage(t, { engine, answer: async ({ texte }) => said(texte, { moteur: "cloud" }) });
  await s.call.askEngine();
  s.call.decrocher();
  assert.deepEqual([s.state().ecoute, s.micOpen, s.state().moteur], ["navigateur", 0, "cloud"]);
  s.recognizer.say("Crêpes et Co");
  s.call.raccrocher();
  await settle();
  assert.deepEqual([s.state().etat, s.sent.at(-1).texte], ["pret", "Crêpes et Co"]);
});

test("Claude read the call: the light says it", async (t) => {
  const s = stage(t, { mac: false, answer: async () => said("ok", { moteur: "cloud", moteurDetail: "claude" }) });
  s.call.envoyerTexte("Allô");
  await settle();
  assert.deepEqual([s.state().moteur, s.state().moteurDetail], ["cloud", "claude"]);
});

test("microphone off: the page is left, a new start, a typed call, too much sound, unplugged", async (t) => {
  const s = stage(t, { answer: async () => said("ok") });
  const open = async () => {
    s.call.decrocher();
    await settle();
    assert.equal(s.micOpen, 1);
  };
  await open();
  s.call.leave();
  assert.deepEqual([s.micOpen, s.state().etat], [0, "repos"]);
  await open();
  s.call.recommencer();
  assert.deepEqual([s.micOpen, s.state().etat], [0, "repos"]);
  await open();
  s.call.envoyerTexte("écrit");
  assert.equal(s.micOpen, 0);
  await settle();
  await open();
  s.ended("trop_lourd");
  await settle();
  assert.deepEqual([s.micOpen, s.state().etat, s.state().arretAutomatique], [0, "pret", "duree"]);
  assert.match(s.state().arretMessage, /trop lourd/);
  await open();
  s.ended("micro_coupe");
  await settle();
  assert.deepEqual([s.micOpen, s.state().etat, s.state().arretAutomatique], [0, "pret", null]);
  assert.match(s.state().arretMessage, /micro/);
});

test("a microphone that opens after the page is left goes off at once", async (t) => {
  const permission = later();
  const s = stage(t, { micro: permission.promise, answer: async () => said("ok") });
  s.call.decrocher();
  await settle();
  assert.equal(s.state().ecoute, null, "nobody listens before the permission");
  s.call.leave();
  permission.resolve();
  await settle();
  assert.deepEqual([s.micOpen, s.state().etat], [0, "repos"]);
});

test("the microphone is refused", async (t) => {
  const permission = later();
  const s = stage(t, { micro: permission.promise, answer: async () => said("ok") });
  s.call.decrocher();
  permission.reject(new Fault(microphoneFault("NotAllowedError")));
  await settle();
  assert.deepEqual([s.state().etat, s.state().erreur.code], ["erreur", "micro_refuse"]);
});

test("a finished answer stays when the page is hidden, and nothing else is sent", async (t) => {
  const s = stage(t, { answer: async () => said("ok") });
  s.call.envoyerTexte("Allô");
  await settle();
  s.call.leave();
  await s.pass(10_000);
  assert.deepEqual([s.state().etat, s.sent.length], ["pret", 1]);
});

test("a dictated report sends nothing before the end", async (t) => {
  const s = stage(t, { live: false, answer: async () => said("Pompe changée") });
  s.call.decrocher();
  await s.pass(LIVE_EVERY_MS * 3);
  assert.equal(s.sent.length, 0);
  s.call.raccrocher();
  await settle();
  assert.deepEqual([s.state().etat, s.state().suite, s.sent.length], ["pret", null, 1]);
});

// ---------- small decisions ----------

test("who listens", () => {
  const engine = { moteur: "mac", macJoignable: true };
  assert.equal(macListens(engine), true);
  assert.equal(macListens({ ...engine, macOccupe: true }), false);
  assert.equal(macListens({ ...engine, macJoignable: false }), false);
  assert.equal(browserTakesOver("mac_occupe", 1), true);
  assert.equal(browserTakesOver("delai", 1), false);
  assert.equal(browserTakesOver("delai", 2), true);
  assert.equal(browserTakesOver("trop_de_demandes", 5), false);
});

test("a silence does not stop the browser's recognition, a refusal does", () => {
  assert.equal(recognitionFault("no-speech"), null);
  assert.equal(recognitionFault("not-allowed"), "micro_refuse");
  assert.equal(recognitionFault("network"), "ecoute_impossible");
});

test("the words of the browser: pieces add up, the repeats of Android do not", () => {
  assert.equal(textOfResults(["bonjour", " c'est Crêpes et Co", " à Nanterre"]), "bonjour c'est Crêpes et Co à Nanterre");
  assert.equal(textOfResults(["bonjour", "Bonjour c'est", "bonjour c'est Crêpes"]), "bonjour c'est Crêpes");
  assert.equal(textOfResults([]), "");
});

test("a long text is cut between two words", () => {
  assert.equal(cutText("un deux trois", 9), "un deux");
  assert.equal(cutText("un deux", 7), "un deux");
  assert.ok(cutText("mot ".repeat(900)).length <= 2000);
});

test("the brief: a French voice of the phone, one sentence at a time", () => {
  const v = (name, lang, localService = true) => ({ name, lang, localService });
  assert.equal(chooseVoice([v("Google français", "fr-FR", false), v("Eddy", "fr-FR"), v("Amélie", "fr-CA"), v("Thomas", "fr-FR"), v("Samantha", "en-US")]).name, "Thomas");
  assert.equal(chooseVoice([v("Samantha", "en-US")]), null);
  assert.deepEqual(sentences("Cherche la cause. Dix visites en un an ! Et après"), ["Cherche la cause.", "Dix visites en un an !", "Et après"]);
});

// ---------- lessons ----------

const severity = (word, niveau = "P2") => ({ id: word, texte: word, statut: "regle_humaine", regle: { type: "gravite", typeMachine: "Machine à glaçons", mots: [word], niveau } });
const part = { id: "p", texte: "p", statut: "gardee", regle: { type: "piece", typeMachine: "Machine à glaçons", marque: "Frigonord", mots: ["glace"], ref: "SONDE-UNI-100" } };

test("50 lessons at most, the newest first, the same one once", () => {
  let kept = [];
  for (let i = 0; i < 60; i++) kept = keepLesson(kept, { ...severity("glace"), id: `l${i}` });
  assert.deepEqual([kept.length, kept[0].id], [MAX_LESSONS, "l59"]);
  assert.equal(keepLesson(kept, { ...severity("glace"), id: "l58" }).filter((l) => l.id === "l58").length, 1);
});

test("the server accepts what is sent back, and it fits in a request", () => {
  const many = [part, ...Array.from({ length: 49 }, () => severity("glace"))];
  const sent = lessonsToSend(many);
  assert.equal(checkLessons(sent).length, sent.length);
  assert.ok(new TextEncoder().encode(JSON.stringify(sent)).length <= MAX_LESSONS_BYTES);
  assert.equal(lessonsToSend([part, severity("glace")], "gravite").length, 1);
  assert.deepEqual(lessonsToSend([{ ...part, regle: null }]), []);
  assert.equal(lessonsToSend(many, undefined, 300).length < 5, true);
});

test("a damaged lesson is dropped before it can block a call", () => {
  assert.equal(readable(part), true);
  assert.equal(readable({ ...part, regle: null }), true);
  for (const bad of [null, "x", {}, { ...part, regle: {} }, { ...severity("glace"), regle: { type: "gravite", mots: ["<b>"], niveau: "P1" } }]) assert.equal(readable(bad), false);
});

// ---------- the dictated report, with the real engine ----------

test("the technician picks a reference: the field, the text and the question follow", async () => {
  const { compteRendu } = await reportFromText("Pompe de vidange changée, le bac était entartré, une heure dix.", "EQ-242112");
  assert.equal(compteRendu.piece.certitude, "a_confirmer");
  const chosen = choosePart(compteRendu, "POMPE-FRI-100");
  assert.deepEqual([chosen.piece.ref, chosen.piece.certitude, chosen.questionsAPoser], ["POMPE-FRI-100", "sure", []]);
  assert.match(chosen.texte, /Pompe de vidange \(POMPE-FRI-100\), cause/);
  const changed = choosePart(chosen, "POMPE-FRI-142");
  assert.match(changed.texte, /Pompe de vidange \(POMPE-FRI-142\), cause/);
  assert.equal(choosePart(compteRendu, "SONDE-UNI-100"), compteRendu, "a reference nobody offered changes nothing");
});
