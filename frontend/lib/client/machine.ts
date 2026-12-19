// One voice, from the first word to the answer: the same code for a call and for a dictated report.
// No React and no browser API here. The microphone and the requests are given from outside, so every path is tested.
import type { Moteur, MoteurDetail, MoteurResponse } from "../api/types.ts";
import {
  ENGINE_FRESH_MS,
  ENGINE_MEMORY_MS,
  Fault,
  LIVE_EVERY_MS,
  MAX_VOICE_S,
  PUBLIC_VOICE_S,
  RETRY_LOST_MS,
  SILENT_GAP_MS,
  TOO_HEAVY,
  UNPLUGGED,
  VOICE_MARGIN_S,
  browserTakesOver,
  cutText,
  joinWords,
  limitSentence,
  macGone,
  macListens,
  toFault,
} from "./voice.ts";

// ---------- what the screen reads ----------

export type Etat = "repos" | "ecoute" | "calcul" | "pret" | "erreur";
/** Who writes the voice down. "navigateur": in Chrome, the voice goes through Google. */
export type Ecoute = "mac" | "navigateur";
export interface Erreur {
  code: string;
  /** Ready to display. */
  message: string;
}

export interface VoiceState<R, S> {
  etat: Etat;
  /** `null` while the microphone is not open yet, and for a typed text. */
  ecoute: Ecoute | null;
  /** The words heard so far. */
  texte: string;
  reponse: R | null;
  suite: S | null;
  /** The last answer. Before a call: what `/api/moteur` says. */
  moteur: Moteur | null;
  moteurDetail: MoteurDetail | null;
  /** A few words may be missing: the Mac stopped while the person was talking. */
  incomplet: boolean;
  /** From the end of the voice to the answer, then to everything. Measured here, network included. */
  dureeReponseMs: number | null;
  dureeMs: number | null;
  /** "duree": nobody hung up, the voice reached the limit (45 s on the Mac, 2 min for the stage, or 4 MB). */
  arretAutomatique: "duree" | null;
  /** Why listening stopped by itself, ready to display. */
  arretMessage: string | null;
  erreur: Erreur | null;
}

// ---------- what the machine needs ----------

export interface Recorder {
  /** All the sound since the start, readable at any moment. */
  audio(): Blob | null;
  /** Turns the microphone off at once, then gives all the sound. */
  stop(): Promise<Blob | null>;
  cancel(): void;
}
export interface Recognizer {
  /** Waits for the last words, not for long. */
  stop(): Promise<string>;
  cancel(): void;
}
export interface Devices {
  /** Opens the microphone. Rejects with a `Fault`. `ended`: the sound cannot go on. */
  record(on: { ended(why: "trop_lourd" | "micro_coupe"): void }): Promise<Recorder>;
  /** `null`: this browser cannot write a voice down. */
  recognize(on: { open(): void; text(text: string): void; failed(fault: Fault): void }): Recognizer | null;
  now(): number;
}

export type Content = { audio: Blob } | { texte: string };
export interface SendOptions<R> {
  /** The person is still talking. */
  live: boolean;
  /** While live: the last answer received. */
  previous: R | null;
  signal: AbortSignal;
}
export interface Job<R, S> {
  send(content: Content, options: SendOptions<R>): Promise<R>;
  /** True: ask for an answer while the person talks. */
  live: boolean;
  /** What follows the answer at once. */
  next?(answer: R, signal: AbortSignal): Promise<S>;
  engine(signal: AbortSignal): Promise<MoteurResponse>;
}
export interface VoiceAnswer {
  moteur: Moteur;
  moteurDetail?: MoteurDetail;
  transcription: string;
}

/** One call, from the pick up to the answer. A result that belongs to an older one is thrown away. */
interface Run {
  abort: AbortController;
  /** Aborted at the end of the voice: a late answer never replaces the final one. */
  liveAbort: AbortController;
  hungUp: boolean;
  source: Ecoute;
  recorder: Recorder | null;
  recognizer: Recognizer | null;
  /** Words written by the Mac before the browser took over. */
  before: string;
  /** Sound nobody could read. It is sent again while the call lasts. */
  lost: Blob | null;
  lostTriedAt: number;
  startedAt: number;
  /** Stops the listening before the server refuses it. */
  limit: ReturnType<typeof setTimeout> | undefined;
  /** The sound is written down up to this moment. */
  coveredAt: number;
  lastLiveAt: number;
  /** Words of the browser, and the last text sent: the same text is not sent twice. */
  browserText: string;
  sentText: string;
  misses: number;
  timers: ReturnType<typeof setTimeout>[];
}

const REST = {
  etat: "repos",
  ecoute: null,
  texte: "",
  reponse: null,
  suite: null,
  incomplet: false,
  dureeReponseMs: null,
  dureeMs: null,
  arretAutomatique: null,
  arretMessage: null,
  erreur: null,
} as const;

export class VoiceMachine<R extends VoiceAnswer, S = null> {
  private readonly job: Job<R, S>;
  private readonly devices: Devices;
  private state: VoiceState<R, S> = { ...REST, moteur: null, moteurDetail: null };
  private readonly listeners = new Set<() => void>();
  private run: Run | null = null;
  /** Would the Mac listen, and when did we learn it. */
  private mac: { listens: boolean; at: number } | null = null;
  /** The voice the Mac accepts from this computer: the stage has more. */
  private macVoiceS = PUBLIC_VOICE_S;

  constructor(job: Job<R, S>, devices: Devices) {
    this.job = job;
    this.devices = devices;
  }

  // ---------- for React ----------

  getState = (): VoiceState<R, S> => this.state;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  private set(change: Partial<VoiceState<R, S>>): void {
    this.state = { ...this.state, ...change };
    for (const listener of this.listeners) listener();
  }

  // ---------- the actions ----------

  /** Call it from a click: some browsers open the microphone only then. */
  decrocher = (): void => {
    if (this.state.etat === "ecoute" || this.state.etat === "calcul") return;
    const run = this.begin();
    this.set({ ...REST, etat: "ecoute" });

    const age = this.mac ? this.devices.now() - this.mac.at : Infinity;
    if (this.mac && !this.mac.listens && age < ENGINE_MEMORY_MS) {
      this.listenInBrowser(run);
    } else {
      // The sound is kept from the first word. If the Mac turns out to be off, the browser takes over.
      this.listenOnMac(run);
      if (age > ENGINE_FRESH_MS) {
        void this.askEngine().then((listens) => {
          if (this.run === run && !run.hungUp && run.source === "mac" && !listens) this.switchToBrowser(run);
        });
      }
    }
    if (this.job.live) this.planLive(run);
  };

  raccrocher = (): void => this.hangUp();

  /** `why`: nobody asked for it. The screen says the reason, and everything said so far is sent as usual. */
  private hangUp(why: Pick<VoiceState<R, S>, "arretAutomatique" | "arretMessage"> | null = null): void {
    const run = this.run;
    if (!run || run.hungUp) return;
    run.hungUp = true;
    run.liveAbort.abort();
    clearTimeout(run.limit);
    run.timers.forEach(clearTimeout);
    const endedAt = this.devices.now();
    this.set({ etat: "calcul", ...why });
    void this.lastWords(run).then((content) => {
      if (this.run !== run) return;
      if (content) void this.finish(run, content, endedAt);
      else this.fail(run, new Fault("voix_absente"));
    });
  }

  /** A typed call or report. Possible at any moment: it replaces what was going on. */
  envoyerTexte = (texte: string): void => {
    const run = this.begin();
    run.hungUp = true;
    const words = texte.trim();
    this.set({ ...REST, etat: "calcul", texte: words });
    if (words) void this.finish(run, { texte: words }, this.devices.now());
    else this.fail(run, new Fault("texte_vide"));
  };

  recommencer = (): void => {
    this.cancel();
    this.set(REST);
  };

  /** The page is left or hidden: the microphone goes off. A finished answer stays on screen. */
  leave = (): void => {
    this.cancel();
    if (this.state.etat === "ecoute" || this.state.etat === "calcul") this.set(REST);
  };

  /** Asks whether the Mac would listen, and moves the light when no answer is on screen. */
  askEngine = async (): Promise<boolean> => {
    let listens = false;
    try {
      const answer = await this.job.engine(new AbortController().signal);
      listens = macListens(answer);
      this.macVoiceS = answer.voixMaxS ?? PUBLIC_VOICE_S;
      if (this.run?.recorder && !this.run.hungUp) this.setLimit(this.run);
      const { etat, reponse } = this.state;
      if (etat === "repos" || (etat === "ecoute" && reponse === null))
        this.set({ moteur: answer.moteur, moteurDetail: answer.moteurDetail ?? null });
    } catch {
      // No answer about the Mac: it cannot be counted on.
    }
    this.learn(listens);
    return listens;
  };

  engineAge = (): number => (this.mac ? this.devices.now() - this.mac.at : Infinity);

  // ---------- one run ----------

  private begin(): Run {
    this.cancel();
    const now = this.devices.now();
    const run: Run = {
      abort: new AbortController(),
      liveAbort: new AbortController(),
      hungUp: false,
      source: "mac",
      recorder: null,
      recognizer: null,
      before: "",
      lost: null,
      lostTriedAt: now,
      startedAt: now,
      limit: undefined,
      coveredAt: now,
      lastLiveAt: now,
      browserText: "",
      sentText: "",
      misses: 0,
      timers: [],
    };
    this.run = run;
    return run;
  }

  /** The only way out of a run: microphone off, requests dropped, timers stopped. */
  private cancel(): void {
    const run = this.run;
    this.run = null;
    if (!run) return;
    clearTimeout(run.limit);
    run.timers.forEach(clearTimeout);
    run.recorder?.cancel();
    run.recognizer?.cancel();
    run.liveAbort.abort();
    run.abort.abort();
  }

  private fail(run: Run, fault: Fault): void {
    if (this.run !== run) return;
    this.cancel();
    // The words already heard stay: they can be finished by hand.
    this.set({ etat: "erreur", erreur: { code: fault.code, message: fault.message } });
  }

  private later(run: Run, ms: number, work: () => void): void {
    run.timers.push(setTimeout(work, ms));
  }

  private learn(listens: boolean): void {
    this.mac = { listens, at: this.devices.now() };
  }

  // ---------- listening ----------

  /** The Mac accepts less voice than the browser: the limit follows who listens, and what the Mac says. */
  private setLimit(run: Run): void {
    const seconds = run.source === "mac" ? this.macVoiceS : MAX_VOICE_S;
    const end = run.startedAt + (seconds - VOICE_MARGIN_S) * 1000;
    clearTimeout(run.limit);
    run.limit = setTimeout(
      () => this.hangUp({ arretAutomatique: "duree", arretMessage: limitSentence(seconds) }),
      Math.max(0, end - this.devices.now()),
    );
  }

  private listenOnMac(run: Run): void {
    run.source = "mac";
    const listening = () => this.run === run && !run.hungUp && run.source === "mac";
    const ended = (why: "trop_lourd" | "micro_coupe") => {
      if (!listening()) return;
      if (why === "trop_lourd") this.hangUp({ arretAutomatique: "duree", arretMessage: TOO_HEAVY });
      else this.hangUp({ arretAutomatique: null, arretMessage: UNPLUGGED });
    };
    this.devices.record({ ended }).then(
      (recorder) => {
        // The person may have left, or hung up, before the microphone opened.
        if (!listening()) return recorder.cancel();
        run.recorder = recorder;
        // A permission may have taken long: the voice starts now.
        run.startedAt = run.coveredAt = this.devices.now();
        this.setLimit(run);
        this.set({ ecoute: "mac" });
      },
      (error) => {
        if (listening()) this.fail(run, toFault(error));
      },
    );
  }

  private listenInBrowser(run: Run): void {
    run.source = "navigateur";
    const listening = () => this.run === run && !run.hungUp;
    run.recognizer = this.devices.recognize({
      open: () => listening() && this.set({ ecoute: "navigateur" }),
      text: (words) => {
        if (this.run !== run) return;
        run.browserText = words;
        this.set({ texte: joinWords(run.before, words) });
      },
      failed: (fault) => {
        if (listening()) this.fail(run, fault);
      },
    });
    if (run.recognizer) this.setLimit(run);
    else this.fail(run, new Fault("navigateur_sans_ecoute"));
  }

  /** The Mac stops answering during the call. The words it wrote stay, the browser listens to the rest. */
  private switchToBrowser(run: Run): void {
    run.before = this.state.texte;
    const recorder = run.recorder;
    run.recorder = null;
    if (recorder && this.devices.now() - run.coveredAt > SILENT_GAP_MS) {
      this.set({ incomplet: true });
      void recorder.stop().then((audio) => {
        run.lost = audio;
        run.lostTriedAt = this.devices.now();
      });
    } else recorder?.cancel();
    this.set({ ecoute: null });
    this.listenInBrowser(run);
  }

  // ---------- while the person talks ----------

  private planLive(run: Run): void {
    const wait = run.lastLiveAt + LIVE_EVERY_MS - this.devices.now();
    this.later(run, Math.max(0, wait), () => void this.live(run));
  }

  /** One request, then the next one is planned: never two at once, so the answers cannot cross. */
  private async live(run: Run): Promise<void> {
    const talking = () => this.run === run && !run.hungUp;
    if (!talking()) return;
    const at = (run.lastLiveAt = this.devices.now());
    const again = run.lost !== null && at - run.lostTriedAt >= RETRY_LOST_MS;
    const content = again ? { audio: run.lost! } : this.newWords(run);
    if (content) {
      const options = { live: true, previous: this.state.reponse, signal: run.liveAbort.signal };
      try {
        const answer = await this.job.send(content, options);
        if (!talking()) return;
        if (again) this.found(run, answer);
        else this.heard(run, answer, "audio" in content ? at : null);
      } catch (error) {
        if (!talking()) return;
        if (again) run.lostTriedAt = this.devices.now();
        else this.missed(run, toFault(error).code);
      }
    }
    if (talking()) this.planLive(run);
  }

  private newWords(run: Run): Content | null {
    if (run.source === "mac") {
      const audio = run.recorder?.audio();
      return audio ? { audio } : null;
    }
    const texte = cutText(this.state.texte);
    if (!texte || texte === run.sentText) return null;
    run.sentText = texte;
    return { texte };
  }

  private heard(run: Run, answer: R, coveredAt: number | null): void {
    run.misses = 0;
    if (coveredAt !== null) {
      run.coveredAt = coveredAt;
      this.learn(true);
    }
    this.set({
      reponse: answer,
      moteur: answer.moteur,
      moteurDetail: answer.moteurDetail ?? null,
      ...(coveredAt !== null && { texte: answer.transcription }),
    });
  }

  /** The Mac is back and has read the sound it had missed: its words go back to their place. */
  private found(run: Run, answer: R): void {
    run.lost = null;
    run.before = answer.transcription;
    this.set({ incomplet: false, texte: joinWords(run.before, run.browserText) });
  }

  private missed(run: Run, code: string): void {
    if (run.source !== "mac") return; // The words are here: the final request will carry them.
    if (code === "audio_trop_long") return this.hangUp({ arretAutomatique: "duree", arretMessage: limitSentence(this.macVoiceS) });
    if (!browserTakesOver(code, ++run.misses)) return;
    this.learn(false);
    this.switchToBrowser(run);
  }

  // ---------- after the voice ----------

  private async lastWords(run: Run): Promise<Content | null> {
    if (run.source === "mac") {
      const audio = (await run.recorder?.stop()) ?? null;
      return audio ? { audio } : null;
    }
    const words = (await run.recognizer?.stop()) ?? "";
    if (this.run !== run) return null;
    const texte = joinWords(run.before, words);
    this.set({ texte });
    return texte ? { texte: cutText(texte) } : null;
  }

  private async finish(run: Run, content: Content, endedAt: number): Promise<void> {
    const signal = run.abort.signal;
    try {
      const answer = await this.sendFinal(run, content, endedAt);
      if (this.run !== run) return;
      const dureeReponseMs = this.devices.now() - endedAt;
      this.set({
        reponse: answer,
        texte: answer.transcription,
        moteur: answer.moteur,
        moteurDetail: answer.moteurDetail ?? null,
        dureeReponseMs,
      });
      let suite: S | null = null;
      let erreur: Erreur | null = null;
      if (this.job.next) {
        try {
          suite = await this.job.next(answer, signal);
        } catch (error) {
          // The form is there: it stays on screen, with what is missing.
          const { code, message } = toFault(error);
          erreur = { code, message };
        }
        if (this.run !== run) return;
      }
      this.set({ etat: "pret", suite, erreur, dureeMs: this.devices.now() - endedAt });
      this.run = null;
    } catch (error) {
      this.fail(run, toFault(error));
    }
  }

  private async sendFinal(run: Run, content: Content, endedAt: number): Promise<R> {
    const options = { live: false, previous: null, signal: run.abort.signal };
    try {
      const answer = await this.job.send(content, options);
      if ("audio" in content) this.learn(true);
      return answer;
    } catch (error) {
      const { code } = toFault(error);
      if ("texte" in content || code === "trop_de_demandes" || this.run !== run) throw error;
      if (macGone(code)) this.learn(false);
      // The voice is over: nobody can listen to it again. The words written during the call are sent instead.
      const texte = cutText(this.state.texte);
      if (!texte) throw macGone(code) ? new Fault("mac_perdu") : error;
      if (endedAt - run.coveredAt > SILENT_GAP_MS) this.set({ incomplet: true });
      return this.job.send({ texte }, options);
    }
  }
}
