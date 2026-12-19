import { connection } from "next/server";
import { apprentissage } from "@/lib/engine/learning/journal";

export async function GET() {
  await connection();
  try {
    return Response.json(apprentissage());
  } catch {
    return Response.json(
      { error: { code: "erreur_interne", message: "Le calcul a échoué. Réessaie." } },
      { status: 500 },
    );
  }
}
