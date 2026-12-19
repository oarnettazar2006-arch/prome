"use client";

import { useEffect, useState } from "react";
import type { Dossier } from "../api/types.ts";
import type { Erreur } from "./machine.ts";
import { getDossiers } from "./routes.ts";
import { toFault } from "./voice.ts";

/** The server asks the Mac at this rhythm at most: faster would show nothing new. */
const READ_EVERY_MS = 5_000;

export interface Dossiers {
  etat: "chargement" | "pret" | "erreur";
  /** Newest first. The last ones received stay on screen during an error. */
  dossiers: Dossier[];
  erreur: Erreur | null;
}

/** The files of one technician (`"E073"`), on the phone. Read again while the page is visible. Example: docs/CLIENT.md. */
export function useDossiers(technicien: string): Dossiers {
  const [answer, setAnswer] = useState<{ of: string; dossiers: Dossier[]; erreur: Erreur | null } | null>(null);

  useEffect(() => {
    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    // One request at a time: the next one is planned when this one is over.
    const read = async () => {
      if (document.visibilityState === "visible") {
        try {
          const dossiers = await getDossiers(technicien, abort.signal);
          if (!abort.signal.aborted) setAnswer({ of: technicien, dossiers, erreur: null });
        } catch (error) {
          const { code, message } = toFault(error);
          if (!abort.signal.aborted)
            setAnswer((last) => ({ of: technicien, dossiers: last?.of === technicien ? last.dossiers : [], erreur: { code, message } }));
        }
      }
      if (!abort.signal.aborted) timer = setTimeout(read, READ_EVERY_MS);
    };
    void read();
    return () => {
      abort.abort();
      clearTimeout(timer);
    };
  }, [technicien]);

  const now = answer?.of === technicien ? answer : null;
  return { etat: !now ? "chargement" : now.erreur ? "erreur" : "pret", dossiers: now?.dossiers ?? [], erreur: now?.erreur ?? null };
}
