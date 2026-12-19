import { connection } from "next/server";
import { answer } from "@/lib/engine/http";
import { examen } from "@/lib/engine/learning/journal";
import { allow } from "@/lib/harness/policy";

/** An exam is computed again at each request: up to half a second of work. Twenty at once held a server for 5 s. */
export async function POST(request: Request) {
  await connection();
  allow("tester_lecon");
  return answer(request, { kind: "examen", perMinute: 6 }, examen);
}
