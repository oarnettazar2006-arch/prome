// What PROME learned or kept during this visit of the app, shared by every space.
// Kept in memory only: nothing is stored, nothing is sent.

import { useSyncExternalStore } from "react";

export type TonNotif = "appris" | "retenu" | "a_tester";

export type Notif = {
  /** The same id twice is the same news: it is shown once. */
  id: string;
  ton: TonNotif;
  /** What happened, in three words. */
  titre: string;
  /** The news itself, in the words of the engine. */
  texte: string;
  /** A measured effect or a next step, when there is one. */
  detail?: string;
  lue: boolean;
};

const VIDE: Notif[] = [];
let liste: Notif[] = VIDE;
const abonnes = new Set<() => void>();

function prevenir() {
  for (const f of abonnes) f();
}

/** Adds a piece of news on top of the list. */
export function notifier(n: Omit<Notif, "lue">) {
  if (liste.some((x) => x.id === n.id)) return;
  liste = [{ ...n, lue: false }, ...liste];
  prevenir();
}

export function toutLire() {
  if (liste.every((n) => n.lue)) return;
  liste = liste.map((n) => (n.lue ? n : { ...n, lue: true }));
  prevenir();
}

function abonner(f: () => void) {
  abonnes.add(f);
  return () => {
    abonnes.delete(f);
  };
}

export function useNotifs(): Notif[] {
  return useSyncExternalStore(
    abonner,
    () => liste,
    () => VIDE,
  );
}
