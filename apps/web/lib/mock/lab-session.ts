"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * A lab session as the LabStates board draws it, played in the browser until the lab orchestrator
 * exists (only with the sample shell, lib/mocks.ts). The times are the mock's own: the board gives
 * the states, not their durations.
 */
export type LabPhase = "provisioning" | "ready" | "checking" | "failed" | "passed" | "ended";
export type LabConnection = "connecting" | "open" | "reconnecting";

/** One provisioning step; the board shows three. */
const STEP_MS = 800;
/** One condition checked. */
const CHECK_MS = 600;
/** The warning shows from here on (the board: "[N] daqiqa qoldi"). */
export const WARN_SECONDS = 5 * 60;
/** "Uzaytirish (+15 daq)". */
export const EXTEND_MINUTES = 15;
/** "Qayta ulanmoqda… (N/5)": one try every 2 s. */
export const RETRIES = 5;
const RETRY_MS = 2000;
export const PROVISIONING_STEPS = 3;

export function useMockLabSession({
  enabled,
  commands,
  passed,
  seconds,
  onPassed,
}: {
  /** Only with the sample shell; otherwise nothing runs. */
  enabled: boolean;
  /** The command of each condition, in order (the lab's steps). */
  commands: string[];
  /** The lab counted before: the session opens on its result. */
  passed: boolean;
  /** Time left when the page opens. */
  seconds: number;
  onPassed: () => void;
}) {
  const [phase, setPhase] = useState<LabPhase>(passed ? "passed" : "ready");
  /** Provisioning steps done, or conditions checked. */
  const [progress, setProgress] = useState(0);
  const [met, setMet] = useState<boolean[]>([]);
  const [remaining, setRemaining] = useState(seconds);
  /** A new environment gets a new terminal. */
  const [environment, setEnvironment] = useState(0);
  const [connection, setConnection] = useState<LabConnection>("open");
  const [attempt, setAttempt] = useState(0);
  // The design's transcript has run every step's command; a new environment has run none.
  const ran = useRef(new Set<string>());
  const passedRef = useRef(onPassed);
  useEffect(() => {
    passedRef.current = onPassed;
  });

  const ended = remaining <= 0 && phase !== "provisioning";
  const ticking = enabled && !ended && phase !== "provisioning";

  useEffect(() => {
    if (!ticking) return;
    const timer = window.setInterval(() => setRemaining((left) => Math.max(0, left - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [ticking]);

  // Provisioning: the steps one by one, then the terminal connects.
  useEffect(() => {
    if (phase !== "provisioning") return;
    const timer = window.setTimeout(() => {
      if (progress < PROVISIONING_STEPS) return setProgress(progress + 1);
      setPhase("ready");
      setConnection("open");
    }, STEP_MS);
    return () => window.clearTimeout(timer);
  }, [phase, progress]);

  // Checking: the conditions one by one, then the result.
  useEffect(() => {
    if (phase !== "checking") return;
    const timer = window.setTimeout(() => {
      if (progress < commands.length) return setProgress(progress + 1);
      const ok = met.every(Boolean);
      setPhase(ok ? "passed" : "failed");
      if (ok) passedRef.current();
    }, CHECK_MS);
    return () => window.clearTimeout(timer);
  }, [phase, progress, met, commands.length]);

  // The connection drops with the network and comes back with it.
  useEffect(() => {
    if (!enabled) return;
    let timer = 0;
    const offline = () => {
      setConnection("reconnecting");
      setAttempt(1);
      timer = window.setInterval(() => setAttempt((n) => Math.min(RETRIES, n + 1)), RETRY_MS);
    };
    const online = () => {
      window.clearInterval(timer);
      setConnection("open");
      setAttempt(0);
    };
    window.addEventListener("offline", offline);
    window.addEventListener("online", online);
    return () => {
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", online);
      window.clearInterval(timer);
    };
  }, [enabled]);

  const restart = useCallback(() => {
    ran.current = new Set();
    setEnvironment((n) => n + 1);
    setRemaining(seconds);
    setProgress(0);
    setPhase("provisioning");
    setConnection("connecting");
  }, [seconds]);

  const check = useCallback(() => {
    setMet(commands.map((command) => ran.current.has(command)));
    setProgress(0);
    setPhase("checking");
  }, [commands]);

  const extend = useCallback(() => setRemaining((left) => left + EXTEND_MINUTES * 60), []);
  const onCommand = useCallback((command: string) => ran.current.add(command), []);

  return {
    phase: ended ? ("ended" as const) : phase,
    progress,
    met,
    remaining,
    environment,
    connection,
    attempt,
    restart,
    check,
    extend,
    onCommand,
  };
}
