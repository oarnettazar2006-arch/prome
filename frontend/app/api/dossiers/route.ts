import { connection } from "next/server";
import { CallError, errorResponse } from "@/lib/engine/call/errors";
import { PER_MINUTE, forCaller, limitRate, readBody } from "@/lib/engine/call/guard";
import { NoSharedFiles, findDossiers, keepDossier } from "@/lib/engine/dossiers";
import { RequestError } from "@/lib/engine/errors";
import { allow } from "@/lib/harness/policy";

const MAX_JSON_BYTES = 4 * 1024;
const UNSHARED: Record<string, string> = {
  mac_injoignable: "Le Mac est éteint : les dossiers ne sont pas partagés. Ouvre le lien de la machine.",
  mac_occupe: "Trop de demandes à la fois pour le Mac. Réessaie dans une minute, ou ouvre le lien de la machine.",
};

/** The files accepted today, newest first. Contract: docs/API.md. */
export async function GET(request: Request) {
  await connection();
  allow("montrer_dossier");
  return respond(request, 200, () => findDossiers(new URL(request.url).searchParams));
}

/** Keeps one accepted file on the Mac. */
export async function POST(request: Request) {
  allow("accepter_dossier", "humain");
  return respond(request, 201, async () => {
    const body = new TextDecoder().decode(await readBody(request, MAX_JSON_BYTES, "texte_trop_long"));
    try {
      return await keepDossier(JSON.parse(body));
    } catch (error) {
      throw error instanceof SyntaxError ? new CallError("requete_invalide") : error;
    }
  });
}

async function respond(request: Request, status: number, work: () => Promise<unknown>) {
  try {
    limitRate(request, "files", PER_MINUTE.finished);
    return Response.json(await forCaller(request, work), { status });
  } catch (error) {
    if (error instanceof RequestError)
      return Response.json({ error: { code: error.code, message: error.message } }, { status: error.status });
    if (error instanceof NoSharedFiles)
      return Response.json(
        {
          error: { code: error.message, message: UNSHARED[error.message] ?? UNSHARED.mac_injoignable },
          lien: error.lien,
        },
        { status: 503 },
      );
    return errorResponse(error);
  }
}
