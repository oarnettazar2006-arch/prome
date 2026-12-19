// The only client of the local service that runs on the Mac (mac/app.py). Every route goes through it.
// Server side only: the shared secret must never reach the browser.
import type { Moteur, MoteurDetail, Refus } from "../../api/types.ts";
import { norm } from "../../data/index.ts";
import { refusal } from "../../harness/refusals.ts";
import { shared } from "../../shared.ts";
import { isOnStage } from "../caller.ts";
import { CallError } from "./errors.ts";
import { readByRules, type Heard } from "./rules.ts";
import { COLD_NEGATIVE, COLD_POSITIVE, brandAlmostSaid, editDistance, nameKind } from "./vocabulary.ts";

/** A Mac that is off never costs more than this. */
const HEALTH_TIMEOUT_MS = 900;
/**
 * The health answer is kept this long, so a burst of calls asks once. Through the tunnel it is kept longer:
 * the plan of the tunnel counts every request. On the Mac itself, asking again costs nothing.
 */
const HEALTH_MEMORY_MS = { onThisMachine: 1_000, tunnel: 5_000 };
/** A Mac that failed or was too slow is left alone this long: the next callers do not wait for it. */
const ASIDE_MS = 15_000;
const TRANSCRIPTION_TIMEOUT_MS = 12_000;
/** The form takes 1 to 3 s. Beyond this, a faster reader takes over. */
const FORM_TIMEOUT_MS = 8_000;
/**
 * Requests of the public through the tunnel, for one server. The free plan of ngrok stops after 20 000 a month,
 * and the stage would lose the Mac with it. One voice takes 1.4 s: the models cannot serve more than 40 a minute anyway.
 */
const PUBLIC_PER_MINUTE = 60;

function settings(): { url: string; secret: string; onThisMachine: boolean } | null {
  const secret = process.env.PROME_MAC_SECRET;
  const raw = process.env.PROME_MAC_URL;
  if (!secret || !raw || !URL.canParse(raw)) return null;
  const url = new URL(raw);
  const onThisMachine = url.hostname === "127.0.0.1" || url.hostname === "localhost";
  // The secret never travels in clear text.
  if (url.protocol !== "https:" && !(url.protocol === "http:" && onThisMachine)) return null;
  return { url: url.origin, secret, onThisMachine };
}

// ---------- one request ----------

export interface MacAnswer {
  status: number;
  data: Record<string, unknown>;
}

type Content = { json: unknown } | { audio: Uint8Array<ArrayBuffer> };

/** `null`: no answer in time, or not an answer of our service (a closed tunnel sends a web page). */
async function send(path: string, timeoutMs: number, content?: Content): Promise<MacAnswer | null> {
  const address = settings();
  if (!address) return null;
  const headers: Record<string, string> = { "x-prome-secret": address.secret };
  if (isOnStage()) headers["x-prome-scene"] = "1";
  if (content) headers["content-type"] = "json" in content ? "application/json" : "application/octet-stream";
  try {
    const response = await fetch(address.url + path, {
      method: content ? "POST" : "GET",
      headers,
      body: content && ("json" in content ? JSON.stringify(content.json) : content.audio),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (response.status === 401) console.error("The Mac refused our secret: check PROME_MAC_SECRET on both sides.");
    // 503 is an answer: « busy », or « no index ». Any other 5xx is a Mac that does not work.
    if (response.status === 401 || (response.status >= 500 && response.status !== 503)) return null;
    const data: unknown = await response.json();
    return typeof data === "object" && data !== null
      ? { status: response.status, data: data as Record<string, unknown> }
      : null;
  } catch {
    return null;
  }
}

/** What the public gets when its share of the tunnel is used up: the same answer as a busy Mac. */
const BUSY: MacAnswer = { status: 503, data: {} };

/** Counts one request of the public through the tunnel. The stage, and a site on the Mac itself, are never stopped. */
function publicShareIsUsed(): boolean {
  if (isOnStage() || settings()?.onThisMachine) return false;
  if (Date.now() - mac.publicMinute.since >= 60_000) mac.publicMinute = { since: Date.now(), count: 0 };
  return ++mac.publicMinute.count > PUBLIC_PER_MINUTE;
}

/**
 * One request to the models. `null`: no answer in time. The Mac is then left alone for a while, by this line only:
 * what fails for a visitor never takes the Mac away from the stage.
 */
export async function askMac(path: string, timeoutMs: number, content?: Content): Promise<MacAnswer | null> {
  if (publicShareIsUsed()) return BUSY;
  const answer = await send(path, timeoutMs, content);
  if (!answer) mac.health[line()] = { answer: Promise.resolve("away"), checkedAt: Date.now(), until: Date.now() + ASIDE_MS };
  return answer;
}

/** One request about the shared files. They say nothing about the models: their failure never sets the Mac aside. */
export async function askMacFiles(timeoutMs: number, content?: Content): Promise<MacAnswer | null> {
  return publicShareIsUsed() ? BUSY : send("/dossiers", timeoutMs, content);
}

// ---------- is it there ----------

/** "busy": it works, but for the stage computer. "away": off, out of reach, too slow, or its models do not work. */
export type MacState = "ready" | "busy" | "away";

interface Health {
  answer: Promise<MacState>;
  checkedAt: number;
  until: number;
}
/** One state for every route: the light and the call see the same Mac. The stage and the public each have their own. */
const mac = shared("mac", () => ({
  health: { stage: null as Health | null, public: null as Health | null },
  publicMinute: { since: 0, count: 0 },
  /** Set once the service answered on the loopback: it is then on the same machine as this code, for good. */
  sameMachine: false,
}));
const line = (): "stage" | "public" => (isOnStage() ? "stage" : "public");

/** What the Mac can do now for this caller. It must answer fast, accept our secret and have its models loaded. */
export function macState(): Promise<MacState> {
  const address = settings();
  if (!address) return Promise.resolve("away");
  const known = mac.health[line()];
  if (known && Date.now() < known.until) return known.answer;
  const check: Health = {
    answer: send("/sante", HEALTH_TIMEOUT_MS).then((r) => {
      const state: MacState = r?.status !== 200 ? "away" : r.data.ok === true ? "ready" : r.data.occupe === true ? "busy" : "away";
      const there = state !== "away" && address.onThisMachine;
      check.checkedAt = Date.now();
      check.until = check.checkedAt + (there ? HEALTH_MEMORY_MS.onThisMachine : HEALTH_MEMORY_MS.tunnel);
      if (there) mac.sameMachine = true;
      return state;
    }),
    checkedAt: Date.now(),
    until: Infinity, // the requests that come during the check share it
  };
  mac.health[line()] = check;
  return check.answer;
}

export const isMacReachable = async (): Promise<boolean> => (await macState()) === "ready";

/** Age of the last health answer, in milliseconds. 0 when the Mac was never asked. */
export function healthAge(): number {
  const known = mac.health[line()];
  return known ? Math.max(0, Date.now() - known.checkedAt) : 0;
}

/** True when this very code runs on the Mac, and not online: the service answered on the loopback. */
export async function runsOnMac(): Promise<boolean> {
  if (!mac.sameMachine && settings()?.onThisMachine) await macState();
  return mac.sameMachine;
}

/**
 * The rule of the light, for every route. "mac": every model used ran on the Mac, or the whole site runs there.
 * Once the words were sent to Claude, it is never "mac" again: not even when Claude refused and rules answered.
 * Rules run where the site runs.
 */
export async function placeOf(used: { reader: MoteurDetail; askedClaude?: boolean; transcribedOnMac?: boolean }): Promise<Moteur> {
  if (used.reader === "claude" || used.askedClaude) return "cloud";
  return used.reader === "modele_local" || used.transcribedOnMac || (await runsOnMac()) ? "mac" : "cloud";
}

/** Forgets everything known about the Mac. */
export function forgetMac(): void {
  Object.assign(mac, { health: { stage: null, public: null }, publicMinute: { since: 0, count: 0 }, sameMachine: false });
}

// ---------- voice ----------

/** Writes a voice down. Only the Mac does it: without it, the caller gets a true reason and sends the text instead. */
export async function transcribeOnMac(audio: Uint8Array<ArrayBuffer>): Promise<{ text: string; seconds: number }> {
  const state = await macState();
  if (state !== "ready") throw new CallError(state === "busy" ? "mac_occupe" : "mac_injoignable");
  const answer = await askMac("/transcription", TRANSCRIPTION_TIMEOUT_MS, { audio });
  if (answer?.status === 503) throw new CallError("mac_occupe");
  if (answer?.status === 413) throw new CallError("audio_trop_long");
  if (answer?.status === 415) throw new CallError("audio_illisible");
  if (answer?.status === 422) throw new CallError("voix_absente");
  const { transcription, secondes } = answer?.data ?? {};
  if (typeof transcription !== "string" || typeof secondes !== "number") throw new CallError("mac_injoignable");
  return { text: transcription.slice(0, 2000), seconds: secondes };
}

// ---------- form ----------

/** Reads a call with the local model. `null`: no form, because the Mac is gone or busy. */
export async function readByMac(text: string): Promise<Heard | null> {
  const answer = await askMac("/fiche", FORM_TIMEOUT_MS, { json: { texte: text } });
  return answer?.status === 200 ? checkForm(text, answer.data) : null;
}

const string = (v: unknown): string | null => (typeof v === "string" && v.trim() !== "" ? v.trim() : null);

/** True when the model's words were really in the call. A model may complete a sentence: we do not. */
function wasSaid(words: string, text: string, share: number): boolean {
  const said = norm(text).split(" ");
  const asked = norm(words)
    .split(" ")
    .filter((w) => w.length > 2);
  if (asked.length === 0) return false;
  const heard = asked.filter((w) => said.some((s) => s === w || (w.length >= 5 && editDistance(w, s) <= 2)));
  return heard.length / asked.length >= share;
}

/** What a model wrote, before any check. */
export interface RawForm {
  client?: unknown;
  type?: unknown;
  marque?: unknown;
  symptome?: unknown;
}

/** Checks the form of a model against the words of the call: nothing counts unless the caller said it. */
export function checkForm(text: string, raw: RawForm): Heard {
  const form = { client: string(raw.client), type: string(raw.type), marque: string(raw.marque), symptome: string(raw.symptome) };
  const rules = readByRules(text);

  // The model names the shop, sometimes with its town: « Maison Garnier à Nanterre ». Only the shop is repeated.
  // This name never chooses the client: match.ts looks for it in the words of the call.
  const model = form.client?.split(/ (?:à|a|de Paris|de Lyon) /)[0].trim() ?? "";
  const names = rules.names.filter((n) => norm(n) !== norm(model));
  const refused: Refus[] = [];
  const isShop = nameKind(model) !== "none";
  const named = isShop && wasSaid(model, text, 0.6);
  if (named) names.unshift(model);
  else if (model !== "")
    refused.push(refusal("client", model, isShop ? "Personne n'a dit ce nom dans l'appel." : "Ces mots ne nomment aucun établissement."));

  // The model may choose between two machines that were said. It cannot add one: no word of a machine, no machine.
  // « La chambre froide », without « positive » nor « négative »: the model cannot know either.
  const justColdRoom = rules.types.length === 2 && rules.types.includes(COLD_POSITIVE) && rules.types.includes(COLD_NEGATIVE);
  const types = form.type && rules.types.includes(form.type) && !justColdRoom ? [form.type] : rules.types;
  if (form.type && !rules.types.includes(form.type)) refused.push(refusal("machine", form.type, "Personne n'a nommé cette machine."));

  const brands =
    rules.brands.length === 0 && form.marque && brandAlmostSaid(text, form.marque) ? [form.marque] : rules.brands;
  if (form.marque && !brands.includes(form.marque)) refused.push(refusal("marque", form.marque, "Cette marque n'a pas été dite."));

  // The rules quote the caller. The model rewords, and adds the date: it only fills the gap when the rules find nothing.
  const reworded = form.symptome?.split(/[,.;]| depuis /)[0].trim() ?? "";
  const quoted = wasSaid(reworded, text, 0.75);
  const symptom = rules.symptom ?? (quoted ? reworded : null);
  if (reworded !== "" && !quoted) refused.push(refusal("symptome", reworded, "Ces mots n'ont pas été dits."));

  return { names, types, brands, symptom, model: { client: named ? model : null, refused } };
}
