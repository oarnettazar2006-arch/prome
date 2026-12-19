// One way to answer a JSON POST: bounded rate, bounded body, simple French errors, never a stack trace.
import { forCaller, limitRate } from "./call/guard.ts";
import { RequestError } from "./errors.ts";

export const MAX_BODY_BYTES = 16_000;

/** Requests per minute and per address. Far above what a person does, far under what would slow the server. */
export interface Rate {
  /** Each route counts on its own. */
  kind: string;
  perMinute: number;
}

const fail = (code: string, message: string, status: number) =>
  Response.json({ error: { code, message } }, { status });

export async function answer(
  request: Request,
  rate: Rate,
  work: (body: unknown) => unknown | Promise<unknown>,
): Promise<Response> {
  try {
    limitRate(request, rate.kind, rate.perMinute);
  } catch {
    return fail("trop_de_demandes", "Trop de demandes à la fois. Réessaie dans une minute.", 429);
  }
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return fail("entree_trop_longue", "La demande est trop grande.", 413);
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return fail("entree_trop_longue", "La demande est trop grande.", 413);
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return fail("entree_invalide", "Le corps de la demande n'est pas du JSON valide.", 400);
  }
  try {
    // The Mac must know whether the stage computer is asking: its own line, and never « busy » because of the public.
    return Response.json(await forCaller(request, () => work(body)));
  } catch (e) {
    if (e instanceof RequestError) return fail(e.code, e.message, e.status);
    return fail("erreur_interne", "Le calcul a échoué. Réessaie.", 500);
  }
}
