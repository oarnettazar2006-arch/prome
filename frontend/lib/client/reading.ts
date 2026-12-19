// The brief read out loud by the phone. No model, no server: the voice of the device.

export interface Voice {
  name: string;
  lang: string;
  localService: boolean;
}

/** Joke and robot voices that macOS and iOS also offer in French. */
const ODD = /^(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|jacques)\b/i;

/** The best French voice of the device. A voice of the device first: the others send the text to a server. */
export function chooseVoice<V extends Voice>(voices: V[]): V | null {
  const score = (v: V) =>
    (v.localService ? 8 : 0) +
    (ODD.test(v.name) ? 0 : 4) +
    (/^fr[-_]fr/i.test(v.lang) ? 2 : 0) +
    (/premium|enhanced|améliorée/i.test(v.name) ? 1 : 0);
  return voices.filter((v) => /^fr\b|^fr_/i.test(v.lang)).sort((a, b) => score(b) - score(a))[0] ?? null;
}

/** One sentence at a time: Chrome goes silent in the middle of a text of more than 15 seconds. */
export const sentences = (text: string): string[] => text.match(/[^.!?]+[.!?]*/g)?.map((s) => s.trim()).filter(Boolean) ?? [];

/** A reading that was replaced still says « interrupted » a moment later: it must not end the new one. */
let reading = 0;

/** Reads at once: call it from a click, an iPhone stays silent otherwise. `false`: this browser cannot speak. */
export function readAloud(text: string, ended: () => void): boolean {
  const synthesis = window.speechSynthesis;
  const parts = sentences(text);
  if (!synthesis || parts.length === 0) return false;
  const mine = ++reading;
  const end = () => {
    if (mine === reading) ended();
  };
  synthesis.cancel();
  const voice = chooseVoice(synthesis.getVoices());
  parts.forEach((part, i) => {
    const utterance = new SpeechSynthesisUtterance(part);
    utterance.lang = "fr-FR";
    utterance.voice = voice;
    utterance.onerror = end;
    if (i === parts.length - 1) utterance.onend = end;
    synthesis.speak(utterance);
  });
  return true;
}

export function stopReading(): void {
  reading++;
  window.speechSynthesis?.cancel();
}

/** Chrome loads its voices after the first question: asked early, they are there at the first click. */
export const loadVoices = (): void => void window.speechSynthesis?.getVoices();
