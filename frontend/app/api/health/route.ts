import { connection } from "next/server";
import { allow } from "@/lib/harness/policy";

export async function GET() {
  await connection();
  allow("dire_son_etat");
  return Response.json({
    ok: true,
    commit:
      process.env.PROME_COMMIT ?? process.env.VERCEL_GIT_COMMIT_SHA ?? "local",
  });
}
