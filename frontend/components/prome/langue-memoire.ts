/**
 * Memory of the FR/EN switch.
 * The engine answers in French and the screen shows its sentences in English
 * (`en()` and friends). Each time one is put in English, the pair is kept here,
 * so that the FR mode can show the engine's own French sentence again.
 */

export type Langue = "en" | "fr";

/** What every visitor gets first. The choice made in this tab wins over it. */
export const LANGUE_PAR_DEFAUT: Langue = "fr";

/** Where the tab keeps its choice (`sessionStorage`). */
export const CLE_LANGUE = "prome-langue";

/** On `<html>` while the page waits for its French words (`app/layout.tsx`, `globals.css`). */
export const ATTENTE = "data-langue-attente";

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
