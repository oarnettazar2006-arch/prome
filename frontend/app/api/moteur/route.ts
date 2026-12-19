import { connection } from "next/server";
import { engineNow } from "@/lib/engine/call/index";
import { allow } from "@/lib/harness/policy";

/** Which engine would answer a call right now. Asked again at each request, never guessed. */
export async function GET() {
  await connection();
  allow("dire_son_etat");
  return Response.json(await engineNow());
}
