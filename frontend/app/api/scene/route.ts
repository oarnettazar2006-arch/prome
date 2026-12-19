import { connection } from "next/server";
import { errorResponse } from "@/lib/engine/call/errors";
import { limitRate } from "@/lib/engine/call/guard";
import { STAGE_COOKIE, stagePass } from "@/lib/engine/caller";
import { allow } from "@/lib/harness/policy";

const TRIES_PER_MINUTE = 10;
const FOUR_HOURS = 4 * 60 * 60;

/** Opened once on the stage computer, before the show. The key leaves the address bar at once; the cookie never holds it. */
export async function GET(request: Request) {
  await connection();
  allow("reserver_mac", "humain");
  const headers = { "cache-control": "no-store", "referrer-policy": "no-referrer" };
  try {
    limitRate(request, "stage key", TRIES_PER_MINUTE);
  } catch (error) {
    return errorResponse(error);
  }
  const pass = stagePass(new URL(request.url).searchParams.get("cle") ?? "");
  if (!pass) return Response.json({ error: { code: "cle_refusee", message: "Cette clé n'est pas la bonne." } }, { status: 403, headers });
  return new Response(null, {
    status: 303,
    headers: {
      ...headers,
      location: "/",
      "set-cookie": `${STAGE_COOKIE}=${pass}; Path=/; Max-Age=${FOUR_HOURS}; HttpOnly; Secure; SameSite=Lax`,
    },
  });
}
