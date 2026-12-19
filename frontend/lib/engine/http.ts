// One way to answer a JSON POST: bounded body, simple French errors, never a stack trace.
import { RequestError } from "./errors.ts";

export const MAX_BODY_BYTES = 16_000;

const fail = (code: string, message: string, status: number) =>
  Response.json({ error: { code, message } }, { status });

export async function answer(request: Request, work: (body: unknown) => unknown): Promise<Response> {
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
    return Response.json(work(body));
  } catch (e) {
    if (e instanceof RequestError) return fail(e.code, e.message, e.status);
    return fail("erreur_interne", "Le calcul a échoué. Réessaie.", 500);
  }
}
