import { connection } from "next/server";
import { engineNow } from "@/lib/engine/call/index";

/** Which engine would answer a call right now. Asked again at each request, never guessed. */
export async function GET() {
  await connection();
  return Response.json(await engineNow());
}
