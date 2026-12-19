"use client";

// Everything the technician's phone shows about one visit, read from the engine.
// Call `useVisite` once, at the top of the space, and pass the result down:
// the thumbnails must not ask the engine a second time.

import { useEffect, useState } from "react";
import type { AppelsResponse, BriefResponse, PropositionsResponse } from "@/lib/api/types";
import { useBrief, useCompteRendu, type CompteRenduDicte } from "@/lib/client";
import { DEMO_DATE, sendProposals } from "@/lib/client/routes";

export type Visite = {
  /** `pret` as soon as the brief is there. The parts can arrive a moment later. */
  etat: "chargement" | "pret" | "erreur";
  /** Ready to display, or `null`. */
  erreur: string | null;
  brief: BriefResponse | null;
  /** `null` while it loads, when the engine refused, or for a day it does not plan. */
  propositions: PropositionsResponse | null;
  propositionsEtat: "chargement" | "pret" | "erreur";
  /** First name of the technician named in the address, when the engine offers them. */
  prenom: string | null;
  /** The phone is reading the brief out loud. */
  lecture: boolean;
  /** This phone has no voice: show the text of the brief. */
  lectureImpossible: boolean;
  /** Call it from a click: an iPhone stays silent otherwise. */
  lire(): void;
  arreter(): void;
  /** The dictated report. `valider()` saves nothing on a server: never write "sent". */
  rapport: CompteRenduDicte;
};

type Reponse = { pour: string; propositions: PropositionsResponse | null };

/**
 * One visit: the brief, the probable parts, and the dictated report.
 * `matricule` is the employee number in the address, for example "E073".
 */
export function useVisite(machineId: string, date: string, matricule?: string | null): Visite {
  const { etat, brief, erreur, lecture, lectureImpossible, lire, arreter } = useBrief(machineId, date);
  const rapport = useCompteRendu(machineId);
  const [reponse, setReponse] = useState<Reponse | null>(null);

  // The brief knows the type and the brand: the engine needs both to look for past cases.
  const machine = brief?.machine ?? null;
  const pour = `${machineId} ${date}`;

  useEffect(() => {
    if (!machine || date !== DEMO_DATE) return;
    const abort = new AbortController();
    const appel = { fiche: { client: null, machine, symptome: null }, transcription: "" } as unknown as AppelsResponse;
    sendProposals(appel, abort.signal).then(
      (propositions) => !abort.signal.aborted && setReponse({ pour, propositions }),
      () => !abort.signal.aborted && setReponse({ pour, propositions: null }),
    );
    return () => abort.abort();
  }, [machine, date, pour]);

  const recue = reponse?.pour === pour ? reponse : null;
  const propositions = recue?.propositions ?? null;
  const echec = etat === "erreur" || date !== DEMO_DATE || (recue !== null && !propositions);
  const personne = propositions?.options.flatMap((o) => o.techniciens).find((t) => t.matricule === matricule);

  return {
    etat,
    erreur: erreur?.message ?? null,
    brief,
    propositions,
    propositionsEtat: propositions ? "pret" : echec ? "erreur" : "chargement",
    prenom: personne?.prenom ?? null,
    lecture,
    lectureImpossible,
    lire,
    arreter,
    rapport,
  };
}
