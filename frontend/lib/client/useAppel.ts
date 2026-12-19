"use client";

import { useState } from "react";
import type { AppelsResponse, PropositionsResponse } from "../api/types.ts";
import { browserDevices } from "./devices.ts";
import { VoiceMachine, type VoiceState } from "./machine.ts";
import { getEngine, sendCall, sendProposals } from "./routes.ts";
import { useVoice } from "./useVoice.ts";

export interface Appel extends Omit<VoiceState<AppelsResponse, PropositionsResponse>, "reponse" | "suite" | "dureeReponseMs"> {
  /** Fills up while the person talks (`appel.enCours`), final once they hang up. */
  appel: AppelsResponse | null;
  propositions: PropositionsResponse | null;
  /** From the hang up to the final form. `dureeMs` goes up to the proposals. */
  dureeFicheMs: number | null;
  decrocher(): void;
  raccrocher(): void;
  recommencer(): void;
  envoyerTexte(texte: string): void;
}

const newCall = () =>
  new VoiceMachine<AppelsResponse, PropositionsResponse>(
    { live: true, send: sendCall, next: sendProposals, engine: getEngine },
    browserDevices,
  );

/** A call, from the microphone to the proposals. Example: docs/CLIENT.md. */
export function useAppel(): Appel {
  const [machine] = useState(newCall);
  const { reponse, suite, dureeReponseMs, ...state } = useVoice(machine);
  const { decrocher, raccrocher, recommencer, envoyerTexte } = machine;
  return {
    ...state,
    appel: reponse,
    propositions: suite,
    dureeFicheMs: dureeReponseMs,
    decrocher,
    raccrocher,
    recommencer,
    envoyerTexte,
  };
}
