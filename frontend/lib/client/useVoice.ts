"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { VoiceAnswer, VoiceMachine, VoiceState } from "./machine.ts";

/** A light on the Mac costs a request through the tunnel: asked rarely, and only on a visible page. */
const ENGINE_EVERY_MS = 20_000;

/** Plugs a voice machine into a page: its state, the light before the call, and the microphone off when the page goes. */
export function useVoice<R extends VoiceAnswer, S>(machine: VoiceMachine<R, S>): VoiceState<R, S> {
  const state = useSyncExternalStore(machine.subscribe, machine.getState, machine.getState);

  // Next.js hides a page instead of removing it, and runs this cleanup in both cases.
  useEffect(() => {
    const look = () => {
      const busy = ["ecoute", "calcul"].includes(machine.getState().etat);
      if (document.visibilityState === "visible" && !busy && machine.engineAge() > ENGINE_EVERY_MS / 2) void machine.askEngine();
    };
    look();
    const timer = setInterval(look, ENGINE_EVERY_MS);
    document.addEventListener("visibilitychange", look);
    window.addEventListener("pagehide", machine.leave);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", look);
      window.removeEventListener("pagehide", machine.leave);
      machine.leave();
    };
  }, [machine]);

  return state;
}
