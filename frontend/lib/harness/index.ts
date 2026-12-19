// GET /api/harness: what surrounds the model. What it reads, what it may do, what stops it, and the proof, computed now.
import type { HarnessResponse } from "../api/types.ts";
import { controls } from "./controls.ts";
import { runExam } from "./evals/run.ts";
import { rights } from "./policy.ts";
import { tools } from "./tools.ts";

export async function harness(): Promise<HarnessResponse> {
  return { outils: await tools(), droits: rights(), controles: controls(), examen: runExam() };
}
