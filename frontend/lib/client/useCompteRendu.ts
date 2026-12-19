"use client";

import { useMemo, useState } from "react";
import type { CompteRendu, ComptesRendusResponse } from "../api/types.ts";
import { browserDevices } from "./devices.ts";
import { VoiceMachine, type VoiceState } from "./machine.ts";
import { choosePart } from "./report.ts";
import { getEngine, sendReport } from "./routes.ts";
import { useVoice } from "./useVoice.ts";

export interface CompteRenduDicte extends Omit<VoiceState<ComptesRendusResponse, null>, "reponse" | "suite" | "dureeReponseMs"> {
  /** The draft, with the parts picked by the technician. */
  compteRendu: CompteRendu | null;
  /** Orders hidden in the dictation, left out. */
  signalements: string[];
  /** The technician said yes. Nothing is saved on a server yet. */
  valide: boolean;
  dicter(): void;
  terminer(): void;
  recommencer(): void;
  envoyerTexte(texte: string): void;
  /** `ref` of one of the `candidats`. */
  choisirPiece(ref: string): void;
  valider(): void;
}

/** A dictated report: same microphone and same fallback as a call. Example: docs/CLIENT.md. */
export function useCompteRendu(machineId: string): CompteRenduDicte {
  const machine = useMemo(
    () =>
      new VoiceMachine<ComptesRendusResponse>(
        { live: false, send: (content, options) => sendReport(machineId, content, options), engine: getEngine },
        browserDevices,
      ),
    [machineId],
  );
  // `suite` and `dureeReponseMs` only speak of a call.
  const voice = useVoice(machine);
  const { etat, ecoute, texte, reponse, moteur, moteurDetail, incomplet, dureeMs, arretAutomatique, arretMessage, erreur } = voice;

  // What the technician did with this very draft. A new draft starts from zero.
  const [edit, setEdit] = useState<{ of: ComptesRendusResponse; compteRendu: CompteRendu; valide: boolean } | null>(null);
  const draft = reponse && (edit?.of === reponse ? edit : { of: reponse, compteRendu: reponse.compteRendu, valide: false });

  const { decrocher, raccrocher, recommencer, envoyerTexte } = machine;
  return {
    etat,
    ecoute,
    texte,
    moteur,
    moteurDetail,
    incomplet,
    dureeMs,
    arretAutomatique,
    arretMessage,
    erreur,
    compteRendu: draft?.compteRendu ?? null,
    signalements: reponse?.signalements ?? [],
    valide: draft?.valide ?? false,
    dicter: decrocher,
    terminer: raccrocher,
    recommencer,
    envoyerTexte,
    choisirPiece: (ref) => {
      if (draft && !draft.valide) setEdit({ ...draft, compteRendu: choosePart(draft.compteRendu, ref) });
    },
    valider: () => {
      if (draft) setEdit({ ...draft, valide: true });
    },
  };
}
