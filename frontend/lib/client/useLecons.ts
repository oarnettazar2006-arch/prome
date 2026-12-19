"use client";

import { useSyncExternalStore } from "react";
import type { DecisionRequest, LeconJournal } from "../api/types.ts";
import { lessonStore } from "./lessons.ts";
import { sendDecision } from "./routes.ts";

export interface Lecons {
  /** Newest first, 50 at most. */
  lecons: LeconJournal[];
  /** Sends a correction, keeps the lesson drawn from it, and gives it back. Rejects with `{ code, message }`. */
  corriger(decision: DecisionRequest): Promise<LeconJournal>;
  garder(lecon: LeconJournal): void;
  oublier(id: string): void;
  toutOublier(): void;
}

async function corriger(decision: DecisionRequest): Promise<LeconJournal> {
  const { lecon } = await sendDecision(decision);
  lessonStore.keep(lecon);
  return lecon;
}

/** The lessons of this browser. `useAppel` sends them back by itself, to the call and to the proposals. */
export function useLecons(): Lecons {
  const lecons = useSyncExternalStore(lessonStore.subscribe, lessonStore.get, lessonStore.getOnServer);
  return { lecons, corriger, garder: lessonStore.keep, oublier: lessonStore.forget, toutOublier: lessonStore.clear };
}
