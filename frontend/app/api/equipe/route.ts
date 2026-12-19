import { connection } from "next/server";
import { equipe, repondre } from "@/lib/engine/equipe";
import { answer } from "@/lib/engine/http";
import { allow } from "@/lib/harness/policy";

const RATE = { kind: "equipe", perMinute: 60 };

/** The day of the Paris team: who is at work, their visits, their free slots. `?date=` from 2026-12-01 to 2026-12-05. */
export async function GET(request: Request) {
  await connection();
  allow("proposer_visite");
  // `answer` reads a JSON body and a GET has none: the date goes in, with the headers the rate limit counts on.
  const date = new URL(request.url).searchParams.get("date");
  const asked = new Request(request.url, { method: "POST", headers: request.headers, body: JSON.stringify({ date }) });
  return answer(asked, RATE, () => equipe(date));
}

/** One question of the planner about that day: { "texte": "Quand Charlotte finit à Clichy ?", "date"?: "2026-12-04" }. */
export async function POST(request: Request) {
  await connection();
  allow("proposer_visite");
  return answer(request, RATE, repondre);
}
