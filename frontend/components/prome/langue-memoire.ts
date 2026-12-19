/**
 * Memory of the FR/EN switch.
 * The engine answers in French and the screen shows its sentences in English
 * (`en()` and friends). Each time one is put in English, the pair is kept here,
 * so that the FR mode can show the engine's own French sentence again.
 */

/** One text as the switch compares it: plain spaces, collapsed, trimmed. */
export function propre(texte: string): string {
  return texte.replace(/[\u00a0\u202f]/g, " ").replace(/\s+/g, " ").trim();
}

/** English wording on screen, and the French sentence of the engine it came from. */
export const ORIGINES = new Map<string, string>();

/** Keeps the pair, and gives the English wording back. Does nothing on the server. */
export function noter(anglais: string, francais: string | null | undefined): string {
  if (typeof window === "undefined" || !anglais || !francais) return anglais;
  if (anglais !== francais) ORIGINES.set(propre(anglais), francais);
  return anglais;
}
