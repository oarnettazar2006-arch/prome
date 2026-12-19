import { connection } from "next/server";
import { apprentissage } from "@/lib/engine/learning/journal";
import { allow } from "@/lib/harness/policy";

export async function GET() {
  await connection();
  allow("tester_lecon");
  try {
    return Response.json(apprentissage());
  } catch {
    return Response.json(
      { error: { code: "erreur_interne", message: "Le calcul a échoué. Réessaie." } },
      { status: 500 },
    );
  }
}
