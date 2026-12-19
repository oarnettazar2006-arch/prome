// The only door between the screens and the routes of docs/API.md.
import type {
  ApiError,
  AppelsResponse,
  BriefResponse,
  ComptesRendusResponse,
  DecisionRequest,
  DecisionResponse,
  Dossier,
  DossierRequest,
  DossiersResponse,
  MoteurResponse,
  PropositionsResponse,
  RegleLecon,
} from "../api/types.ts";
import { lessonStore, lessonsToSend } from "./lessons.ts";
import type { Content, SendOptions } from "./machine.ts";
import { Fault, MAX_TEXT } from "./voice.ts";

/** Day and slot of the demo: the dataset stops on this day. */
export const DEMO_DATE = "2026-12-01";
export const DEMO_SLOT = "10:00-12:00";

/** The server gives up on the Mac after 12 s of voice and 8 s of form. */
const FINAL_TIMEOUT_MS = 30_000;
const LIVE_TIMEOUT_MS = 15_000;
const TIMEOUT_MS = 15_000;
const ENGINE_TIMEOUT_MS = 4_000;

interface Ask {
  body?: FormData | object;
  signal?: AbortSignal;
  timeoutMs?: number;
}

async function ask<T>(path: string, { body, signal, timeoutMs = TIMEOUT_MS }: Ask = {}): Promise<T> {
  // `AbortSignal.any` is missing on phones that are only two years old.
  const abort = new AbortController();
  const stop = () => abort.abort();
  let late = false;
  const timer = setTimeout(() => {
    late = true;
    stop();
  }, timeoutMs);
  signal?.addEventListener("abort", stop);
  if (signal?.aborted) stop();
  try {
    const form = body instanceof FormData;
    const response = await fetch(path, {
      method: body ? "POST" : "GET",
      headers: body && !form ? { "content-type": "application/json" } : undefined,
      body: form ? body : body && JSON.stringify(body),
      cache: "no-store",
      signal: abort.signal,
    });
    const data = (await response.json().catch(() => null)) as T | ApiError | null;
    if (response.ok && data) return data as T;
    const refusal = data as (ApiError & { lien?: string | null }) | null;
    throw new Fault(refusal?.error?.code ?? "erreur_interne", refusal?.error?.message, refusal?.lien);
  } catch (error) {
    if (error instanceof Fault) throw error;
    throw new Fault(late ? "delai" : "reseau");
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", stop);
  }
}

/** A lesson the server refuses must never block a call: the request leaves again without any. */
async function withLessons<T>(only: RegleLecon["type"] | undefined, send: (lecons: { regle: RegleLecon }[]) => Promise<T>) {
  const lessons = lessonsToSend(lessonStore.get(), only);
  try {
    return await send(lessons);
  } catch (error) {
    const refused = error instanceof Fault && (error.code === "requete_invalide" || error.code === "entree_invalide");
    if (!refused || lessons.length === 0) throw error;
    return send([]);
  }
}

export const getEngine = (signal: AbortSignal) =>
  ask<MoteurResponse>("/api/moteur", { signal, timeoutMs: ENGINE_TIMEOUT_MS });

export function sendCall(content: Content, { live, previous, signal }: SendOptions<AppelsResponse>) {
  const timeoutMs = live ? LIVE_TIMEOUT_MS : FINAL_TIMEOUT_MS;
  const fiche = live ? previous?.fiche : undefined;
  return withLessons("gravite", (lecons) => {
    if ("texte" in content)
      return ask<AppelsResponse>("/api/appels", { body: { texte: content.texte, enCours: live, fiche, lecons }, signal, timeoutMs });
    const body = new FormData();
    body.append("audio", content.audio, "appel");
    if (live) body.append("enCours", "true");
    if (fiche) body.append("fiche", JSON.stringify(fiche));
    if (lecons.length > 0) body.append("lecons", JSON.stringify(lecons));
    return ask<AppelsResponse>("/api/appels", { body, signal, timeoutMs });
  });
}

export const sendProposals = ({ fiche, transcription }: AppelsResponse, signal: AbortSignal) =>
  withLessons(undefined, (lecons) =>
    ask<PropositionsResponse>("/api/propositions", {
      body: { fiche, transcription: transcription.slice(0, MAX_TEXT), date: DEMO_DATE, creneau: DEMO_SLOT, lecons },
      signal,
    }),
  );

export function sendReport(machineId: string, content: Content, { signal }: SendOptions<ComptesRendusResponse>) {
  let body: FormData | object = { ...content, machineId };
  if ("audio" in content) {
    body = new FormData();
    (body as FormData).append("audio", content.audio, "compte-rendu");
    (body as FormData).append("machineId", machineId);
  }
  return ask<ComptesRendusResponse>("/api/comptes-rendus", { body, signal, timeoutMs: FINAL_TIMEOUT_MS });
}

export const getBrief = (machineId: string, date: string, signal: AbortSignal) =>
  ask<BriefResponse>(`/api/machines/${encodeURIComponent(machineId)}/brief?date=${encodeURIComponent(date)}`, { signal });

export const sendDossier = async (dossier: DossierRequest): Promise<Dossier> =>
  (await ask<DossiersResponse>("/api/dossiers", { body: dossier })).dossiers[0];

export const getDossiers = async (technicien: string, signal: AbortSignal): Promise<Dossier[]> =>
  (await ask<DossiersResponse>(`/api/dossiers?technicien=${encodeURIComponent(technicien)}`, { signal })).dossiers;

export const sendDecision =(decision: DecisionRequest) => ask<DecisionResponse>("/api/decisions", { body: decision });
