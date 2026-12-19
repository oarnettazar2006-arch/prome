"use client";

import { useState } from "react";
import type { AppelsResponse, Dossier, OptionTechnicien, PropositionsResponse } from "../api/types.ts";
import { browserDevices } from "./devices.ts";
import { VoiceMachine, type Erreur, type VoiceState } from "./machine.ts";
import { DEMO_SLOT, getEngine, sendCall, sendDossier, sendProposals } from "./routes.ts";
import { useVoice } from "./useVoice.ts";
import { toFault } from "./voice.ts";

export interface Appel extends Omit<VoiceState<AppelsResponse, PropositionsResponse>, "reponse" | "suite" | "dureeReponseMs"> {
  /** Fills up while the person talks (`appel.enCours`), final once they hang up. */
  appel: AppelsResponse | null;
  propositions: PropositionsResponse | null;
  /** From the hang up to the final form. `dureeMs` goes up to the proposals. */
  dureeFicheMs: number | null;
  /** The file kept on the Mac once a technician is chosen. The phone sees it with `useDossiers`. */
  dossier: Dossier | null;
  dossierEnCours: boolean;
  /** The technician's page for this machine. Also given when the Mac is off: then the file is not shared. */
  lien: string | null;
  erreurDossier: Erreur | null;
  decrocher(): void;
  raccrocher(): void;
  recommencer(): void;
  envoyerTexte(texte: string): void;
  /** One of `propositions.options`. Choosing again replaces the file. */
  choisirTechnicien(option: OptionTechnicien): Promise<void>;
}

const newCall = () =>
  new VoiceMachine<AppelsResponse, PropositionsResponse>(
    { live: true, send: sendCall, next: sendProposals, engine: getEngine },
    browserDevices,
  );

const NO_FILE = { dossier: null, dossierEnCours: false, lien: null, erreurDossier: null };

/** A call, from the microphone to the proposals and the chosen technician. Example: docs/CLIENT.md. */
export function useAppel(): Appel {
  const [machine] = useState(newCall);
  const { reponse, suite, dureeReponseMs, ...state } = useVoice(machine);

  // The file belongs to these proposals: a new call starts without one.
  const [file, setFile] = useState<{ of: PropositionsResponse } & Pick<Appel, keyof typeof NO_FILE>>();
  const { dossier, dossierEnCours, lien, erreurDossier } = suite && file?.of === suite ? file : NO_FILE;

  const choisirTechnicien = async (option: OptionTechnicien) => {
    if (!reponse?.fiche.machine || !suite || dossierEnCours) return;
    const keep = (change: Partial<typeof file>) => setFile({ ...NO_FILE, ...change, of: suite });
    keep({ dossierEnCours: true });
    try {
      const kept = await sendDossier({
        machineId: reponse.fiche.machine.id,
        date: suite.date,
        creneau: DEMO_SLOT,
        symptome: reponse.fiche.symptome,
        gravite: reponse.gravite.niveau,
        technicien: option.techniciens[0].matricule,
        pieces: suite.pieces.map((p) => p.ref).slice(0, 3),
      });
      keep({ dossier: kept, lien: kept.lien });
    } catch (error) {
      const { code, message, lien: page } = toFault(error);
      keep({ lien: page, erreurDossier: { code, message } });
    }
  };

  const { decrocher, raccrocher, recommencer, envoyerTexte } = machine;
  return {
    ...state,
    appel: reponse,
    propositions: suite,
    dureeFicheMs: dureeReponseMs,
    dossier,
    dossierEnCours,
    lien,
    erreurDossier,
    decrocher,
    raccrocher,
    recommencer,
    envoyerTexte,
    choisirTechnicien,
  };
}
