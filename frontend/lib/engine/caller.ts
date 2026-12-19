// Who is asking, for the length of one request: the stage computer, or the public.
// The stage computer opens /api/scene?cle=... once, then a cookie recognises it. The Mac then works for it first.
import { AsyncLocalStorage } from "node:async_hooks";
import { createHash, timingSafeEqual } from "node:crypto";
import { shared } from "../shared.ts";

interface Caller {
  onStage: boolean;
  /** Counts one answer of the paid model for this caller. False: no more for now. */
  mayPay: () => boolean;
}

const current = shared("caller", () => new AsyncLocalStorage<Caller>());

export const withCaller = <T>(caller: Caller, work: () => T): T => current.run(caller, work);
export const isOnStage = (): boolean => current.getStore()?.onStage ?? false;
/** Without a known caller, the paid model is never called. */
export const mayPay = (): boolean => current.getStore()?.mayPay() ?? false;

// ---------- the key of the stage ----------

export const STAGE_COOKIE = "prome-scene";
const MIN_KEY = 16;

const digest = (text: string): string => createHash("sha256").update(text).digest("hex");
const same = (a: string, b: string): boolean => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** What the cookie holds, or `null` when no key is set on this server: then nobody is on stage. */
function expected(): string | null {
  const key = process.env.PROME_SCENE_KEY ?? "";
  return key.length >= MIN_KEY ? digest(`prome-scene ${key}`) : null;
}

/** The cookie to keep when the key is right, or `null`. */
export function stagePass(key: string): string | null {
  const pass = expected();
  return pass && same(digest(`prome-scene ${key}`), pass) ? pass : null;
}

export function hasStagePass(request: Request): boolean {
  const pass = expected();
  if (!pass) return false;
  const cookies = (request.headers.get("cookie") ?? "").split(";").map((c) => c.trim());
  return cookies.some((c) => c.startsWith(`${STAGE_COOKIE}=`) && same(c.slice(STAGE_COOKIE.length + 1), pass));
}
