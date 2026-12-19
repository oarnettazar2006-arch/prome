import { connection } from "next/server";
import { RequestError } from "@/lib/engine/errors";
import { journee } from "@/lib/engine/tournee";
import { allow } from "@/lib/harness/policy";

/** The day of one technician, and the van. Contract: docs/API.md. */
export async function GET(request: Request, ctx: { params: Promise<{ matricule: string }> }) {
  await connection();
  allow("preparer_brief");
  const { matricule } = await ctx.params;
  const asked = new URL(request.url).searchParams;
  try {
    return Response.json(journee(matricule, asked.get("date"), asked.get("machine")));
  } catch (e) {
    const known = e instanceof RequestError ? e : new RequestError("erreur_interne", "Le calcul a échoué. Réessaie.", 500);
    return Response.json({ error: { code: known.code, message: known.message } }, { status: known.status });
  }
}
