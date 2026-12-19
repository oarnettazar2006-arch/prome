// The steps shown with an answer: what was really read, how many rows, how long it took.
import type { Etape } from "../api/types.ts";

const round = (ms: number): number => Math.round(ms * 100) / 100;
export const thousands = (n: number): string => n.toLocaleString("fr-FR");
export const plural = (n: number, one: string, many = `${one}s`): string => `${thousands(n)} ${n > 1 ? many : one}`;

/** What one step says: a short French sentence, and the number of rows of its source when it is a table. */
export interface Told {
  detail: string;
  lignes?: number;
}

/** Runs one step and writes down what it really read and how long it took. */
export function measured<T>(etapes: Etape[], source: string, run: () => T, tell: (result: T) => Told): T {
  const start = performance.now();
  const result = run();
  const dureeMs = round(performance.now() - start);
  const { detail, lignes = null } = tell(result);
  etapes.push({ source, detail, lignes, dureeMs });
  return result;
}

/** Same, for a step that waits for something outside of this server. */
export async function measuredAsync<T>(
  etapes: Etape[],
  source: string,
  run: () => Promise<T>,
  tell: (result: T) => Told,
): Promise<T> {
  const start = performance.now();
  const result = await run();
  const dureeMs = round(performance.now() - start);
  const { detail, lignes = null } = tell(result);
  etapes.push({ source, detail, lignes, dureeMs });
  return result;
}
