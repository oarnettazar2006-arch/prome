import { connection } from "next/server";
import { forCaller } from "@/lib/engine/call/guard";
import { engineNow } from "@/lib/engine/readers";

/** Which engine would answer a call right now, for this caller. Asked again at each request, never guessed. */
export async function GET(request: Request) {
  await connection();
  return Response.json(await forCaller(request, engineNow));
}
