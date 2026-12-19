import { connection } from "next/server";
import { answer } from "@/lib/engine/http";
import { checkDecision, decide } from "@/lib/engine/learning/journal";
import { checkFiche } from "@/lib/engine/propositions";

export async function POST(request: Request) {
  await connection();
  return answer(request, { kind: "decisions", perMinute: 30 }, (body) => decide(checkDecision(body, checkFiche)));
}
