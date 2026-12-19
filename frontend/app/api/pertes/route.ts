import { connection } from "next/server";
import { pertes } from "@/lib/engine/pertes";
import { allow } from "@/lib/harness/policy";

/** Where the company loses money, and what to do on Monday. Contract: docs/API.md. */
export async function GET() {
  await connection();
  allow("calculer_pertes");
  try {
    return Response.json(pertes());
  } catch {
    return Response.json({ error: { code: "erreur_interne", message: "Le calcul a échoué. Réessaie." } }, { status: 500 });
  }
}
