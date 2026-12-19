import { connection } from "next/server";

export async function GET() {
  await connection();
  return Response.json({
    ok: true,
    commit:
      process.env.PROME_COMMIT ?? process.env.VERCEL_GIT_COMMIT_SHA ?? "local",
  });
}
