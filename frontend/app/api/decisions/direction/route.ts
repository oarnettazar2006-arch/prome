import { connection } from "next/server";
import { decisionDirection } from "@/lib/engine/decision";

export async function GET() {
  await connection();
  try {
    return Response.json(decisionDirection());
  } catch {
    return Response.json(
      { error: { code: "erreur_interne", message: "Le calcul a échoué. Réessaie." } },
      { status: 500 },
    );
  }
}
