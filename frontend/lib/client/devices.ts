// The microphone and the speech recognition of the browser, behind the small interface of machine.ts.
// Whatever happens here, the microphone goes off: every path ends in `release` or `abort`.
import type { Devices, Recognizer, Recorder } from "./machine.ts";
import { Fault, MAX_AUDIO_BYTES, joinWords, microphoneFault, recognitionFault, textOfResults } from "./voice.ts";

/** Formats the Mac reads (mac/engine.py). Chrome, Edge and Firefox take the first one, Safari the second. */
const FORMATS = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"];
/** Two minutes of voice weigh about 700 KB: each request sends the whole call again. */
const BITS_PER_SECOND = 48_000;
/** The sound is cut into pieces of this length, so that it can be read at any moment. */
const PIECE_MS = 500;
/** A browser that does not say it has stopped is not waited for any longer. */
const STOP_TIMEOUT_MS = 1_500;
/** A recognition that stops this fast, this many times in a row, does not work. */
const QUICK_END_MS = 500;
const MAX_QUICK_ENDS = 4;

async function record(on: Parameters<Devices["record"]>[0]): Promise<Recorder> {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") throw new Fault("micro_absent");
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
  } catch (error) {
    throw new Fault(microphoneFault(error instanceof Error ? error.name : ""));
  }
  const release = () => stream.getTracks().forEach((track) => track.stop());

  try {
    const mimeType = FORMATS.find((format) => MediaRecorder.isTypeSupported(format));
    const recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: BITS_PER_SECOND });
    const pieces: Blob[] = [];
    let size = 0;
    const audio = () => (size > 0 ? new Blob(pieces, { type: recorder.mimeType }) : null);
    recorder.ondataavailable = ({ data }) => {
      if (data.size === 0) return;
      pieces.push(data);
      size += data.size;
      if (size > MAX_AUDIO_BYTES) on.ended("trop_lourd");
    };
    stream.getAudioTracks().forEach((track) => (track.onended = () => on.ended("micro_coupe")));
    recorder.start(PIECE_MS);

    return {
      audio,
      stop: () =>
        new Promise((resolve) => {
          const done = () => resolve(audio());
          if (recorder.state === "inactive") done();
          else {
            recorder.onstop = done;
            setTimeout(done, STOP_TIMEOUT_MS);
            recorder.stop();
          }
          release();
        }),
      cancel: () => {
        recorder.ondataavailable = null;
        if (recorder.state !== "inactive") recorder.stop();
        release();
      },
    };
  } catch {
    release();
    throw new Fault("micro_absent");
  }
}

// ---------- speech recognition ----------

/** The part of the Web Speech API used here. TypeScript does not ship it. */
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionMaker = new () => Recognition;

/** In Chrome the voice goes to Google's servers, in Safari to Apple's: the screen says it with `ecoute`. */
function recognize(on: Parameters<Devices["recognize"]>[0]): Recognizer | null {
  const w = window as { SpeechRecognition?: RecognitionMaker; webkitSpeechRecognition?: RecognitionMaker };
  const Maker = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  if (!Maker) return null;

  const recognition = new Maker();
  recognition.lang = "fr-FR";
  recognition.continuous = true;
  recognition.interimResults = true;

  // The browser ends a session by itself after a silence: a new one starts, and the words add up.
  let past = "";
  let current = "";
  let fault: Fault | null = null;
  let startedAt = 0;
  let quickEnds = 0;
  let finished: ((words: string) => void) | null = null;
  const words = () => joinWords(past, current);

  const start = () => {
    startedAt = performance.now();
    try {
      recognition.start();
    } catch {
      on.failed(new Fault("ecoute_impossible"));
    }
  };
  recognition.onstart = () => on.open();
  recognition.onresult = ({ results }) => {
    current = textOfResults(Array.from(results, (result) => result[0]?.transcript ?? ""));
    on.text(words());
  };
  recognition.onerror = ({ error }) => {
    const code = recognitionFault(error);
    if (code) fault = new Fault(code);
  };
  recognition.onend = () => {
    past = words();
    current = "";
    if (finished) return finished(past);
    quickEnds = performance.now() - startedAt < QUICK_END_MS ? quickEnds + 1 : 0;
    if (quickEnds >= MAX_QUICK_ENDS) fault ??= new Fault("ecoute_impossible");
    if (fault) on.failed(fault);
    else start();
  };
  const cancel = () => {
    recognition.onstart = recognition.onresult = recognition.onerror = recognition.onend = null;
    recognition.abort();
  };
  start();

  return {
    stop: () =>
      new Promise((resolve) => {
        finished = resolve;
        setTimeout(() => {
          resolve(words());
          cancel();
        }, STOP_TIMEOUT_MS);
        recognition.stop();
      }),
    cancel,
  };
}

export const browserDevices: Devices = { record, recognize, now: () => performance.now() };
