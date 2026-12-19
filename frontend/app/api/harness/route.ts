import { connection } from "next/server";
import { errorResponse } from "@/lib/engine/call/errors";
import { forCaller, limitRate } from "@/lib/engine/call/guard";
import { harness } from "@/lib/harness/index";
import { allow } from "@/lib/harness/policy";

/** The exam is sat again at each request: a person reads this page, a script has no reason to. */
const PER_MINUTE = 20;

/** Tools, rights, controls and the standing exam. Contract: docs/API.md. */
export async function GET(request: Request) {
  await connection();
  try {
    limitRate(request, "harness", PER_MINUTE);
    allow("dire_son_etat");
    return Response.json(await forCaller(request, harness));
  } catch (error) {
    return errorResponse(error);
  }
}
