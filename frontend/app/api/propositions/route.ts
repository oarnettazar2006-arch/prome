import { connection } from "next/server";
import { answer } from "@/lib/engine/http";
import { answerProposal, checkRequest } from "@/lib/engine/propositions";

export async function POST(request: Request) {
  await connection();
  return answer(request, { kind: "propositions", perMinute: 60 }, (body) =>
    // The client of the Mac comes with O06. Until then, the words answer.
    answerProposal(checkRequest(body), async () => null),
  );
}
