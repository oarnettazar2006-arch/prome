// One call, two engines. The Mac runs the models. Without it, rules compute the same form online.
// Nothing is ever read from a recorded answer.
import type { AppelsResponse, Moteur } from "../../api/types.ts";
import { proposeSeverity } from "../severity.ts";
import { CallError } from "./errors.ts";
import { forgetMac, isMacReachable, readByMac, transcribeOnMac } from "./mac.ts";
import { matchClient, matchMachine } from "./match.ts";
import { readByRules, type Heard } from "./rules.ts";

export const MAX_TEXT = 2000;

/** Client, machine, severity and questions, from what was heard. Same code for both engines. */
export function buildAnswer(moteur: Moteur, text: string, heard: Heard): AppelsResponse {
  const client = matchClient(heard.names, text);
  const machine = client.found ? matchMachine(client.found, heard.types, heard.brands, text) : null;

  const questions = [client.question, machine?.question ?? null];
  if (!client.found && heard.types.length === 0) questions.push("Quelle machine est en panne ?");
  if (!heard.symptom) questions.push("Que fait la machine exactement ?");

  const found = machine?.found ?? null;
  return {
    moteur,
    transcription: text,
    fiche: {
      client: client.found && {
        id: client.found.id,
        nom: client.found.nom,
        ville: client.found.ville,
        sousContrat: client.found.sousContrat,
      },
      machine: found && { id: found.id, type: found.type, marque: found.marque },
      symptome: heard.symptom,
    },
    gravite: proposeSeverity({
      text,
      symptom: heard.symptom,
      machineId: found?.id ?? null,
      type: found?.type ?? (heard.types.length === 1 ? heard.types[0] : null),
      underContract: client.found?.sousContrat ?? false,
    }),
    questionsAPoser: questions.filter((q): q is string => q !== null),
  };
}

export async function answerText(input: string): Promise<AppelsResponse> {
  const text = input.replace(/\s+/g, " ").trim();
  if (text === "") throw new CallError("texte_vide");
  if (text.length > MAX_TEXT) throw new CallError("texte_trop_long");
  if (await isMacReachable()) {
    try {
      return buildAnswer("mac", text, await readByMac(text));
    } catch {
      // The Mac stopped during the call: the rules take over, and the answer says so.
      forgetMac();
    }
  }
  return buildAnswer("cloud", text, readByRules(text));
}

export async function answerAudio(audio: Uint8Array<ArrayBuffer>): Promise<AppelsResponse> {
  if (audio.length === 0) throw new CallError("audio_illisible");
  if (!(await isMacReachable())) throw new CallError("mac_injoignable");
  return answerText(await transcribeOnMac(audio));
}
