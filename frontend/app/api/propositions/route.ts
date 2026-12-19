import { connection } from "next/server";
import { answer } from "@/lib/engine/http";
import { answerProposal, checkRequest } from "@/lib/engine/propositions";
import { askSimilar } from "@/lib/engine/similar/mac";

export async function POST(request: Request) {
  await connection();
  return answer(request, { kind: "propositions", perMinute: 60 }, (body) => answerProposal(checkRequest(body), askSimilar));
}
