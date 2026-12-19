// The only client of the local service that runs on the Mac (mac/app.py). Every route goes through it.
// Server side only: the shared secret must never reach the browser.
import type { Moteur, MoteurDetail, Refus } from "../../api/types.ts";
import { norm } from "../../data/index.ts";
import { refusal } from "../../harness/refusals.ts";
import { shared } from "../../shared.ts";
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

/** One request to the local service. `null`: the Mac did not answer in time. It is then left alone for a while. */
export async function askMac(path: string, timeoutMs: number, content?: Content): Promise<MacAnswer | null> {
  const answer = await send(path, timeoutMs, content);
  if (!answer) mac.health = { answer: Promise.resolve(false), checkedAt: Date.now(), until: Date.now() + ASIDE_MS };
  return answer;
}

// ---------- is it there ----------

interface Health {
  answer: Promise<boolean>;
  checkedAt: number;
  until: number;
}
/** One state for every route: the light and the call see the same Mac. */
const mac = shared("mac", () => ({
  health: null as Health | null,
  /** Set once the service answered on the loopback: it is then on the same machine as this code, for good. */
  sameMachine: false,
}));

/** True when the Mac answers fast, accepts our secret and has its models loaded. */
export function isMacReachable(): Promise<boolean> {
  const address = settings();
  if (!address) return Promise.resolve(false);
  if (mac.health && Date.now() < mac.health.until) return mac.health.answer;
  const check: Health = {
    answer: send("/sante", HEALTH_TIMEOUT_MS).then((r) => {
      const ok = r?.status === 200 && r.data.ok === true;
      const memory = ok && address.onThisMachine ? HEALTH_MEMORY_MS.onThisMachine : HEALTH_MEMORY_MS.tunnel;
      check.checkedAt = Date.now();
      check.until = check.checkedAt + memory;
      if (ok && address.onThisMachine) mac.sameMachine = true;
      return ok;
    }),
    checkedAt: Date.now(),
    until: Infinity, // the requests that come during the check share it
  };
  mac.health = check;
  return check.answer;
}

/** Age of the last health answer, in milliseconds. 0 when the Mac was never asked. */
export const healthAge = (): number => (mac.health ? Math.max(0, Date.now() - mac.health.checkedAt) : 0);

/** True when this very code runs on the Mac, and not online: the service answered on the loopback. */
export async function runsOnMac(): Promise<boolean> {
  if (!mac.sameMachine && settings()?.onThisMachine) await isMacReachable();
  return mac.sameMachine;
}

/**
 * The rule of the light, for every route. "mac": the model that read the text, or the one that wrote the voice down,
 * ran on the Mac, or the whole site runs there. Rules run where the site runs.
 */
export async function placeOf(reader: MoteurDetail, transcribedOnMac = false): Promise<Moteur> {
  return reader === "modele_local" || transcribedOnMac || (await runsOnMac()) ? "mac" : "cloud";
}

/** Forgets everything known about the Mac. */
export function forgetMac(): void {
  mac.health = null;
  mac.sameMachine = false;
}

// ---------- voice ----------

export async function transcribeOnMac(audio: Uint8Array<ArrayBuffer>): Promise<{ text: string; seconds: number }> {
  const answer = await askMac("/transcription", TRANSCRIPTION_TIMEOUT_MS, { audio });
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
