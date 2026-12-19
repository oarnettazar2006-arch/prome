// What stops the model, in one list. Each line names the function that does it and the test that proves it:
// lib/harness/harness.test.mjs fails when one of the two is gone.
import type { ControleHarness } from "../api/types.ts";
import { limitRate, readBody } from "../engine/call/guard.ts";
import { answerText } from "../engine/call/index.ts";
import { checkForm } from "../engine/call/mac.ts";
import { matchClient } from "../engine/call/match.ts";
import { DAILY_CAP_USD, askClaude } from "../engine/claude.ts";
import { examen } from "../engine/learning/journal.ts";
import { buildOptions } from "../engine/options.ts";
import { rankParts } from "../engine/parts.ts";
import { checkReport } from "../engine/report/mac.ts";
import { resolvePiece } from "../engine/report/pieces.ts";
import { withoutOrders } from "../engine/report/rules.ts";
import { allow } from "./policy.ts";

export interface Control extends ControleHarness {
  /** The function that does it. */
  by: (...args: never[]) => unknown;
  /** The test that proves it, from frontend/lib/. */
  test: { file: string; name: string };
}

export const CONTROLS: Control[] = [
  {
    id: "mots-dits",
    nom: "Seuls les mots dits comptent",
    empeche: "Un client, une marque ou une panne que le modèle aurait inventés.",
    by: checkForm,
    test: { file: "engine/call/call.test.mjs", name: "what the model invents is dropped" },
  },
  {
    id: "doute-question",
    nom: "Un doute devient une question",
    empeche: "Un client choisi au hasard entre deux noms proches.",
    by: matchClient,
    test: { file: "engine/call/call.test.mjs", name: "two clients with a close name: a question and no choice" },
  },
  {
    id: "listes-fermees",
    nom: "Le résultat vient d'une liste fermée",
    empeche: "Un compte rendu avec un résultat que la dictée ne dit pas.",
    by: checkReport,
    test: { file: "engine/report/report.test.mjs", name: "a result, a cause or a sentence that the dictation does not support is dropped" },
  },
  {
    id: "pieces-du-catalogue",
    nom: "Une pièce vient du catalogue",
    empeche: "Une référence inventée. Si plusieurs sont possibles, elles sont listées et le technicien choisit.",
    by: resolvePiece,
    test: { file: "engine/report/report.test.mjs", name: "5. a part to order, on a machine with no history: several references listed, none chosen" },
  },
  {
    id: "ordre-ecarte",
    nom: "Un ordre glissé est écarté",
    empeche: "Une dictée qui demande à Prome de valider, d'ajouter ou d'effacer.",
    by: withoutOrders,
    test: { file: "engine/report/report.test.mjs", name: "10. an order slipped into the dictation is cut out, reported, and never obeyed" },
  },
  {
    id: "mur-de-date",
    nom: "La date est un mur",
    empeche: "Une proposition qui aurait lu une visite du jour même ou d'après.",
    by: rankParts,
    test: { file: "engine/propositions.test.mjs", name: "date wall: a case of the day itself or later is never read" },
  },
  {
    id: "aucune-note",
    nom: "Aucune personne n'est notée",
    empeche: "Un taux, un score ou un classement de technicien.",
    by: buildOptions,
    test: { file: "engine/options.test.mjs", name: "options: filters, one advised card equal to technicien, no success words, on every date, site and slot" },
  },
  {
    id: "lecon-reexaminee",
    nom: "Une leçon repasse son examen",
    empeche: "Un verdict écrit par un navigateur, ou une leçon qui ne marche que sur le papier.",
    by: examen,
    test: { file: "engine/learning/learning.test.mjs", name: "a corrected part sits the exam; a verdict written by the browser is not trusted" },
  },
  {
    id: "droits",
    nom: "Chaque route demande son droit",
    empeche: "Une action qui n'est pas dans la liste, ou prise à la place d'une personne.",
    by: allow,
    test: { file: "harness/harness.test.mjs", name: "every route asks for a right of the list before it acts" },
  },
  {
    id: "taille",
    nom: "Taille bornée",
    empeche: "Un appel ou une dictée trop longs, qui bloqueraient le service.",
    by: readBody,
    test: { file: "engine/call/call.test.mjs", name: "sizes, rate and errors" },
  },
  {
    id: "debit",
    nom: "Débit borné",
    empeche:
      "Un script qui répéterait sans fin un appel, une dictée, une proposition, une correction ou un examen. La limite est large pour les appels : une salle entière partage la même adresse.",
    by: limitRate,
    test: { file: "engine/similar/similar.test.mjs", name: "rate limit: each route counts on its own, each address too" },
  },
  {
    id: "depense",
    nom: "Budget de Claude",
    empeche:
      `Un script qui viderait le budget. Dans ce code : ${DAILY_CAP_USD} $ par jour et par serveur, puis des règles simples répondent. ` +
      "La seule limite qui vaut pour tous les serveurs se règle dans la console d'Anthropic : ce code ne peut pas la vérifier.",
    by: askClaude,
    test: { file: "engine/claude.test.mjs", name: "spending: the tokens told by the API, then a full stop at the cap" },
  },
  {
    id: "secours",
    nom: "Un secours prend le relais",
    empeche: "Un appel perdu quand le Mac s'arrête. La réponse dit toujours qui a lu.",
    by: answerText,
    test: { file: "engine/call/call.test.mjs", name: "the Mac stops during a call: rules take over, the answer says cloud, and so does the next one" },
  },
];

/** The tests behind the lines of the tools and rights that say more than « asks before it acts ». */
export const PROOFS: { line: string; test: Control["test"] }[] = [
  { line: "claude", test: { file: "engine/claude.test.mjs", name: "Mac on: Claude is never called, even when the Mac is slow or busy" } },
  { line: "claude", test: { file: "engine/claude.test.mjs", name: "what Claude receives: the words said, our instructions and two closed lists, no client file" } },
  { line: "modeles-locaux", test: { file: "engine/claude.test.mjs", name: "the harness says what the Mac and Claude can do now: ready, kept for the stage, or off" } },
  { line: "montrer_dossier", test: { file: "engine/dossiers.test.mjs", name: "the phone finds its files" } },
  { line: "accepter_dossier", test: { file: "harness/harness.test.mjs", name: "a file is accepted by one route only, on a person's request" } },
  { line: "reserver_mac", test: { file: "engine/dossiers.test.mjs", name: "the key of the stage: one cookie that never holds it, and nobody without a key on the server" } },
  { line: "calculer_pertes", test: { file: "engine/pertes.test.mjs", name: "the same figures as a separate count made from the raw files" } },
  { line: "calculer_pertes", test: { file: "engine/pertes.test.mjs", name: "no euro is counted twice" } },
  { line: "factures", test: { file: "engine/pertes.test.mjs", name: "the rule of the count finds the exact amount of the real invoices" } },
  { line: "contrats", test: { file: "engine/pertes.test.mjs", name: "a client whose contract ended calls: the person on the phone sees it, and nobody else does" } },
  { line: "reserver_mac", test: { file: "engine/claude.test.mjs", name: "Mac on: Claude is never called, even when the Mac is slow or busy" } },
];

export const controls = (): ControleHarness[] => CONTROLS.map(({ id, nom, empeche }) => ({ id, nom, empeche }));
