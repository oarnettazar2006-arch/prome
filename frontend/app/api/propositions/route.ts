import { connection } from "next/server";
import { answer } from "@/lib/engine/http";
import { answerProposal, checkRequest } from "@/lib/engine/propositions";
import { askSimilar } from "@/lib/engine/similar/mac";
import { allow } from "@/lib/harness/policy";

export async function POST(request: Request) {
  await connection();
  allow("proposer_visite");
  return answer(request, { kind: "propositions", perMinute: 60 }, (body) => answerProposal(checkRequest(body), askSimilar));
}
