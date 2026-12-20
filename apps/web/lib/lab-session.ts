"use client";

import type { Schemas } from "@kubesec/api-client";
import { useEffect, useState } from "react";
import { routes } from "./routes";

export type LabSession = Schemas["LabSession"];
export type CheckRun = Schemas["CheckRun"];
type LabEvent = Schemas["LabEvent"];

const KINDS: Schemas["LabEventKind"][] = [
  "snapshot",
  "state",
  "queue",
  "provisioning",
  "check_progress",
  "check_done",
  "extended",
  "expiring",
  "ended",
];

/** States with an environment the learner can use (and a terminal). */
const USABLE: Schemas["SessionState"][] = ["ready", "checking", "passed", "failed"];
/** States that have not ended: the event stream is open for them. */
const LIVE: Schemas["SessionState"][] = ["queued", "provisioning", ...USABLE];

export const isUsable = (session: LabSession) => USABLE.includes(session.state);
export const isLive = (session: LabSession) => LIVE.includes(session.state);

/** Seconds the event stream waits before it is opened again after it failed for good. */
const REOPEN_SECONDS = 3;

/**
 * A run arrives twice, from the action that started it and from the event stream, in either
 * order: keep the one that got further.
 */
export function newerRun(current: CheckRun | null, next: CheckRun | null): CheckRun | null {
  if (!next) return current;
  if (!current || current.id !== next.id) return next;
  const finished = (run: CheckRun) => run.state === "done" || run.state === "error";
  if (finished(current) && !finished(next)) return current;
  return next.results.length >= current.results.length ? next : current;
}

/**
 * The session as its event stream tells it (D-123). Every event carries the whole session, so the
 * newest one is rendered as it is. The stream runs while the session is live; EventSource
 * reconnects by itself after a network error (the server starts again with a snapshot), and one
 * that failed for good (an error status) is opened again after a few seconds.
 */
export function useLabSession(initial: LabSession | null) {
  const [session, setSession] = useState(initial);
  const [run, setRun] = useState<CheckRun | null>(initial?.lastCheck ?? null);
  const [expiring, setExpiring] = useState<{ minutes: number; at: number } | null>(null);
  const [opened, setOpened] = useState(0);
  const id = session?.id;
  const live = session ? isLive(session) : false;

  useEffect(() => {
    if (!id || !live) return;
    const source = new EventSource(routes.labEvents(id));
    let retry: ReturnType<typeof setTimeout> | undefined;
    const onEvent = (message: MessageEvent<string>) => {
      const event = JSON.parse(message.data) as LabEvent;
      setSession(event.session);
      setRun((current) => newerRun(current, event.checkRun ?? event.session.lastCheck ?? null));
      if (event.kind === "expiring" && event.minutesLeft != null)
        setExpiring({ minutes: event.minutesLeft, at: Date.now() });
      if (!isLive(event.session)) source.close();
    };
    for (const kind of KINDS) source.addEventListener(kind, onEvent as EventListener);
    source.onerror = () => {
      if (source.readyState !== EventSource.CLOSED) return;
      retry = setTimeout(() => setOpened((n) => n + 1), REOPEN_SECONDS * 1000);
    };
    return () => {
      clearTimeout(retry);
      source.close();
    };
  }, [id, live, opened]);

  return {
    session,
    run,
    expiring,
    /** A session from an action's answer (start, extend, stop). */
    replace: (next: LabSession) => {
      setSession(next);
      if (next.id !== id) setRun(next.lastCheck ?? null);
    },
    /** A run from the check action's answer. */
    started: (next: CheckRun) => setRun((current) => newerRun(current, next)),
  };
}

/** The current time, every second while `on`. */
export function useNow(on: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!on) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [on]);
  return now;
}

/** Seconds until the session's environment is removed; `null` without an expiry. */
export function secondsLeft(session: LabSession | null, now: number): number | null {
  if (!session?.expiresAt || !isUsable(session)) return null;
  return Math.max(0, Math.floor((Date.parse(session.expiresAt) - now) / 1000));
}

/** "MM:SS", or "H:MM:SS" from an hour. */
export function clock(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}
