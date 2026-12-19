import { connection } from "next/server";
import type { MoteurResponse } from "@/lib/api/types";
import { isMacReachable } from "@/lib/engine/call/mac";

/** Which engine would answer right now. Asked again at each request, never guessed. */
export async function GET() {
  await connection();
  const macJoignable = await isMacReachable();
  return Response.json({ moteur: macJoignable ? "mac" : "cloud", macJoignable } satisfies MoteurResponse);
}
