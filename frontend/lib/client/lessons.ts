// The lessons drawn from corrections. The server does not keep them: this browser does, and sends them back.
import type { Lecon, LeconJournal, RegleLecon } from "../api/types.ts";

/** The server refuses more. */
export const MAX_LESSONS = 50;
/** A request holds 16 KB, with the form and up to 2,000 characters of call. */
export const MAX_LESSONS_BYTES = 9_000;
const KEY = "prome-lecons";

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

/** A damaged or older entry is dropped: the server would refuse the whole call because of it. */
export function readable(v: unknown): v is LeconJournal {
  if (!isRecord(v) || typeof v.id !== "string" || typeof v.texte !== "string") return false;
  const rule = v.regle;
  if (rule === null || rule === undefined) return true;
  if (!isRecord(rule) || !Array.isArray(rule.mots) || rule.mots.length === 0 || rule.mots.length > 4) return false;
  if (!rule.mots.every((m) => typeof m === "string" && /^[a-z]{4,40}$/.test(m))) return false;
  return rule.type === "piece" ? typeof rule.ref === "string" : rule.type === "gravite" && typeof rule.niveau === "string";
}

/** Newest first. The same correction made twice counts once. */
export const keepLesson = (lessons: LeconJournal[], lesson: LeconJournal): LeconJournal[] =>
  [lesson, ...lessons.filter((l) => l.id !== lesson.id)].slice(0, MAX_LESSONS);

/**
 * What goes back to the server: only `regle`, the one field it reads. The newest first, as many as a request can hold.
 * A call only looks at corrected severities: the others would be dead weight every 3 seconds.
 */
export function lessonsToSend(
  lessons: Pick<Lecon, "regle">[],
  only?: RegleLecon["type"],
  maxBytes = MAX_LESSONS_BYTES,
): { regle: RegleLecon }[] {
  const sent: { regle: RegleLecon }[] = [];
  let bytes = 2;
  for (const { regle } of lessons.slice(0, MAX_LESSONS)) {
    if (!regle || (only && regle.type !== only)) continue;
    bytes += new TextEncoder().encode(JSON.stringify({ regle })).length + 1;
    if (bytes > maxBytes) break;
    sent.push({ regle });
  }
  return sent;
}

// ---------- one store for the whole page ----------

const NONE: LeconJournal[] = [];
let current: LeconJournal[] | null = null;
const listeners = new Set<() => void>();

function read(): LeconJournal[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter(readable).slice(0, MAX_LESSONS) : NONE;
  } catch {
    return NONE;
  }
}

function write(lessons: LeconJournal[]): void {
  current = lessons;
  try {
    localStorage.setItem(KEY, JSON.stringify(lessons));
  } catch {
    // Private window or full storage: the lessons last as long as the page.
  }
  listeners.forEach((listener) => listener());
}

export const lessonStore = {
  get: (): LeconJournal[] => (current ??= read()),
  /** While the server draws the page, nobody has lessons. */
  getOnServer: (): LeconJournal[] => NONE,
  keep: (lesson: LeconJournal): void => write(keepLesson(lessonStore.get(), lesson)),
  forget: (id: string): void => write(lessonStore.get().filter((l) => l.id !== id)),
  clear: (): void => write(NONE),
  subscribe(listener: () => void): () => void {
    // Another tab corrected Prome: both see the same lessons.
    const changed = (event: StorageEvent) => {
      if (event.key !== KEY && event.key !== null) return;
      current = null;
      listener();
    };
    listeners.add(listener);
    window.addEventListener("storage", changed);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", changed);
    };
  },
};
