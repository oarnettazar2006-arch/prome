"use client";

import { useEffect, useState } from "react";
import type { BriefResponse } from "../api/types.ts";
import type { Erreur } from "./machine.ts";
import { loadVoices, readAloud, stopReading } from "./reading.ts";
import { DEMO_DATE, getBrief } from "./routes.ts";
import { toFault } from "./voice.ts";

export interface Brief {
  etat: "chargement" | "pret" | "erreur";
  brief: BriefResponse | null;
  erreur: Erreur | null;
  /** The phone is talking. */
  lecture: boolean;
  /** This browser has no voice: show the text. */
  lectureImpossible: boolean;
  /** Call it from a click: an iPhone stays silent otherwise. */
  lire(): void;
  arreter(): void;
}

/** The brief of a machine, read out loud by the phone. Example: docs/CLIENT.md. */
export function useBrief(machineId: string, date: string = DEMO_DATE): Brief {
  const asked = `${machineId} ${date}`;
  const [answer, setAnswer] = useState<{ asked: string; brief: BriefResponse | null; erreur: Erreur | null } | null>(null);
  const [lecture, setLecture] = useState(false);
  const [lectureImpossible, setImpossible] = useState(false);

  useEffect(() => {
    const abort = new AbortController();
    loadVoices();
    getBrief(machineId, date, abort.signal).then(
      (brief) => !abort.signal.aborted && setAnswer({ asked, brief, erreur: null }),
      (error) => {
        const { code, message } = toFault(error);
        if (!abort.signal.aborted) setAnswer({ asked, brief: null, erreur: { code, message } });
      },
    );
    // Another machine, or the page is left: the phone stops talking.
    return () => {
      abort.abort();
      stopReading();
      setLecture(false);
    };
  }, [asked, machineId, date]);

  const now = answer?.asked === asked ? answer : null;
  const brief = now?.brief ?? null;
  return {
    etat: brief ? "pret" : now?.erreur ? "erreur" : "chargement",
    brief,
    erreur: now?.erreur ?? null,
    lecture,
    lectureImpossible,
    lire: () => {
      if (!brief) return;
      const speaks = readAloud(brief.texteALire, () => setLecture(false));
      setLecture(speaks);
      setImpossible(!speaks);
    },
    arreter: () => {
      stopReading();
      setLecture(false);
    },
  };
}
