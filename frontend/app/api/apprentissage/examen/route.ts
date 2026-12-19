import { connection } from "next/server";
import { answer } from "@/lib/engine/http";
import { examen } from "@/lib/engine/learning/journal";

/** An exam is computed again at each request: up to half a second of work. */
export async function POST(request: Request) {
  await connection();
  return answer(request, { kind: "examen", perMinute: 20 }, examen);
}
