// Client of the local service that runs on the Mac (mac/app.py).
// Server side only: the shared secret must never reach the browser.
import { norm } from "../../data/index.ts";
import { CallError } from "./errors.ts";
import { readByRules, type Heard } from "./rules.ts";
import { COLD_NEGATIVE, COLD_POSITIVE, brandAlmostSaid, editDistance, nameKind } from "./vocabulary.ts";

/** A Mac that is off never costs more than this. */
const HEALTH_TIMEOUT_MS = 900;
/** The answer is kept this long, so a burst of calls asks once. */
const HEALTH_MEMORY_MS = 5_000;
const TRANSCRIPTION_TIMEOUT_MS = 30_000;
const FORM_TIMEOUT_MS = 25_000;

interface MacForm {
  client: string | null;
  type: string | null;
  marque: string | null;
  symptome: string | null;
}

function settings(): { url: string; secret: string } | null {
  const secret = process.env.PROME_MAC_SECRET;
  const raw = process.env.PROME_MAC_URL;
  if (!secret || !raw || !URL.canParse(raw)) return null;
  const url = new URL(raw);
  const onThisMachine = url.hostname === "127.0.0.1" || url.hostname === "localhost";
  // The secret never travels in clear text.
  if (url.protocol !== "https:" && !(url.protocol === "http:" && onThisMachine)) return null;
  return { url: url.origin, secret };
}

export async function ask(path: string, timeoutMs: number, init: { body?: BodyInit; type?: string } = {}): Promise<Response> {
  const mac = settings();
  if (!mac) throw new Error("Mac not configured");
  return fetch(mac.url + path, {
    method: init.body === undefined ? "GET" : "POST",
    headers: { "x-prome-secret": mac.secret, ...(init.type ? { "content-type": init.type } : {}) },
    body: init.body,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(timeoutMs),
  });
}

let health: { at: number; answer: Promise<boolean> } | null = null;

/** True when the Mac answers, accepts our secret and has its models loaded. */
export function isMacReachable(): Promise<boolean> {
  if (!settings()) return Promise.resolve(false);
  if (health && Date.now() - health.at < HEALTH_MEMORY_MS) return health.answer;
  const answer = ask("/sante", HEALTH_TIMEOUT_MS)
    .then(async (r) => {
      if (r.status === 401) console.error("The Mac refused our secret: check PROME_MAC_SECRET on both sides.");
      return r.ok && ((await r.json()) as { ok?: unknown }).ok === true;
    })
    .catch(() => false);
  health = { at: Date.now(), answer };
  return answer;
}

/** Forgets the last health answer. Called when a request to the Mac fails. */
export function forgetMac(): void {
  health = null;
}

export async function transcribeOnMac(audio: Uint8Array<ArrayBuffer>): Promise<{ text: string; seconds: number }> {
  let response: Response;
  try {
    response = await ask("/transcription", TRANSCRIPTION_TIMEOUT_MS, { body: audio, type: "application/octet-stream" });
  } catch {
    forgetMac();
    throw new CallError("mac_injoignable");
  }
  if (response.status === 413) throw new CallError("audio_trop_long");
  if (response.status === 415) throw new CallError("audio_illisible");
  if (response.status === 422) throw new CallError("voix_absente");
  const data = response.ok ? ((await response.json()) as { transcription?: unknown; secondes?: unknown }) : {};
  if (typeof data.transcription !== "string" || typeof data.secondes !== "number") {
    forgetMac();
    throw new CallError("mac_injoignable");
  }
  return { text: data.transcription.slice(0, 2000), seconds: data.secondes };
}

// ---------- form ----------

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

/** Reads a call with the local model, then checks each answer against the words of the call. */
export async function readByMac(text: string): Promise<Heard> {
  const response = await ask("/fiche", FORM_TIMEOUT_MS, { body: JSON.stringify({ texte: text }), type: "application/json" });
  if (!response.ok) throw new Error(`Mac form: ${response.status}`);
  const raw = (await response.json()) as Partial<Record<keyof MacForm, unknown>>;
  return checkForm(text, {
    client: string(raw.client),
    type: string(raw.type),
    marque: string(raw.marque),
    symptome: string(raw.symptome),
  });
}

export function checkForm(text: string, form: MacForm): Heard {
  const rules = readByRules(text);

  // The model names the shop, sometimes with its town: « Maison Garnier à Nanterre ». Only the shop is repeated.
  // This name never chooses the client: match.ts looks for it in the words of the call.
  const model = form.client?.split(/ (?:à|a|de Paris|de Lyon) /)[0].trim() ?? "";
  const names = rules.names.filter((n) => norm(n) !== norm(model));
  if (model !== "" && nameKind(model) !== "none" && wasSaid(model, text, 0.6)) names.unshift(model);

  // The model may choose between two machines that were said. It cannot add one: no word of a machine, no machine.
  // « La chambre froide », without « positive » nor « négative »: the model cannot know either.
  const justColdRoom = rules.types.length === 2 && rules.types.includes(COLD_POSITIVE) && rules.types.includes(COLD_NEGATIVE);
  const types = form.type && rules.types.includes(form.type) && !justColdRoom ? [form.type] : rules.types;

  const brands =
    rules.brands.length === 0 && form.marque && brandAlmostSaid(text, form.marque) ? [form.marque] : rules.brands;

  // The rules quote the caller. The model rewords, and adds the date: it only fills the gap when the rules find nothing.
  const reworded = form.symptome?.split(/[,.;]| depuis /)[0].trim() ?? "";
  const symptom = rules.symptom ?? (wasSaid(reworded, text, 0.75) ? reworded : null);

  return { names, types, brands, symptom };
}
