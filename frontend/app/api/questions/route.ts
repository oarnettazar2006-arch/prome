import { connection } from "next/server";
import { answer } from "@/lib/engine/http";
import { repondre } from "@/lib/engine/questions";
import { allow } from "@/lib/harness/policy";

/** A technician asks how a fault was repaired before. Contract: docs/API.md. */
export async function POST(request: Request) {
  await connection();
  allow("proposer_visite");
  return answer(request, { kind: "questions", perMinute: 60 }, repondre);
}
