import { connection } from "next/server";
import { answer } from "@/lib/engine/http";
import { examen } from "@/lib/engine/learning/journal";

export async function POST(request: Request) {
  await connection();
  return answer(request, examen);
}
