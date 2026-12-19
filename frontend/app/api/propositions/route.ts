import { connection } from "next/server";
import { MAX_BODY_BYTES, RequestError, checkRequest, proposer } from "@/lib/engine/propositions";

function fail(code: string, message: string, status: number) {
  return Response.json({ error: { code, message } }, { status });
}

export async function POST(request: Request) {
  await connection();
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
    return Response.json(proposer(checkRequest(body)));
  } catch (e) {
    if (e instanceof RequestError) return fail(e.code, e.message, e.status);
    return fail("erreur_interne", "Le calcul a échoué. Réessaie.", 500);
  }
}
