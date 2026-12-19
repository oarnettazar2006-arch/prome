import { connection } from "next/server";
import { answer } from "@/lib/engine/http";
import { checkDecision, decide } from "@/lib/engine/learning/journal";
import { checkFiche } from "@/lib/engine/propositions";
import { CORRECTION, allow } from "@/lib/harness/policy";

/** A person corrects Prome: the request carries what they decided, and why. */
export async function POST(request: Request) {
  await connection();
  return answer(request, { kind: "decisions", perMinute: 30 }, (body) => {
    const decision = checkDecision(body, checkFiche);
    allow(CORRECTION[decision.champ], "humain");
    return decide(decision);
  });
}
