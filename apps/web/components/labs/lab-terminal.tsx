"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionFailure, ActionResult } from "@kubesec/api-client/result";
import { Button, LabReconnecting } from "@kubesec/ui";
import { XtermTerminal } from "@kubesec/ui/terminal";
import { useTranslations } from "next-intl";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { labTerminalTicket } from "@/lib/actions/labs";
import { CLOSE, labSocket, RECONNECTABLE } from "@/lib/lab-terminal";

/** Connections tried in a row after the gateway or the network dropped one. */
export const RETRIES = 5;

export type TerminalState = "connecting" | "open" | "reconnecting" | "closed";

type ClosedText =
  "idle" | "replaced" | "ended" | "forbidden" | "noSession" | "rateLimited" | "failed";

const CLOSED_TEXT: Partial<Record<number, ClosedText>> = {
  [CLOSE.idle]: "idle",
  [CLOSE.replaced]: "replaced",
  [CLOSE.ended]: "ended",
  [CLOSE.forbidden]: "forbidden",
  [CLOSE.noSession]: "noSession",
};

/** Why core-api refused a ticket: its code (D-165), else its status. */
const refusedText = (ticket: ActionFailure): ClosedText => {
  if (ticket.code === "lab-terminal-rate-limit") return "rateLimited";
  if (ticket.code === "lab-not-usable" || ticket.error === "conflict") return "ended";
  if (ticket.error === "notFound") return "noSession";
  return "failed";
};

/**
 * The session's terminal on the gateway (D-124). Every connection takes a fresh single-use ticket
 * from core-api (through a Server Action, so the access token stays on the server). A connection
 * the gateway or the network dropped is tried again up to five times; idle (4408), replaced by
 * another tab (4409) and the others say why and offer to connect again.
 */
export function LabTerminal({
  sessionId,
  onState,
}: {
  sessionId: string;
  /** For the header's indicator. */
  onState?: (state: TerminalState) => void;
}) {
  const t = useTranslations("lab");
  const [connection, setConnection] = useState<{ key: number; url: string } | null>(null);
  const [state, setState] = useState<TerminalState>("connecting");
  const [attempt, setAttempt] = useState(0);
  const [closed, setClosed] = useState<ClosedText | null>(null);
  const [closing, setClosing] = useState<{ reason: string; inSeconds: number } | null>(null);
  const attempts = useRef(0);
  const keys = useRef(0);
  const retry = useRef<ReturnType<typeof setTimeout>>(undefined);

  const report = useEffectEvent((next: TerminalState) => onState?.(next));
  useEffect(() => report(state), [state]);

  const take = (ticket: ActionResult<Schemas["TerminalTicket"]>) => {
    if (!ticket.ok) {
      setClosed(refusedText(ticket));
      setState("closed");
      return;
    }
    keys.current += 1;
    setConnection({ key: keys.current, url: ticket.data.url });
  };
  const accept = useEffectEvent(take);
  const open = () => void labTerminalTicket(sessionId).then(take);

  useEffect(() => {
    let mounted = true;
    void labTerminalTicket(sessionId).then((ticket) => {
      if (mounted) accept(ticket);
    });
    return () => {
      mounted = false;
      clearTimeout(retry.current);
    };
  }, [sessionId]);

  const reconnect = () => {
    attempts.current = 0;
    setAttempt(0);
    setClosed(null);
    setClosing(null);
    // The closed connection's ticket is used up. Kept, it would mount the terminal again on its
    // address at once (the gateway answers 4401, and that retry raced the new ticket).
    setConnection(null);
    setState("connecting");
    open();
  };

  const onClose = (code: number) => {
    setClosing(null);
    if (RECONNECTABLE.includes(code) && attempts.current < RETRIES) {
      attempts.current += 1;
      setAttempt(attempts.current);
      setState("reconnecting");
      retry.current = setTimeout(open, Math.min(attempts.current, 3) * 1000);
      return;
    }
    setClosed(CLOSED_TEXT[code] ?? "failed");
    setState("closed");
  };

  const closedText = closed === null ? null : t(`term.closed.${closed}`);

  return (
    <div className="relative h-full">
      {connection && state !== "closed" ? (
        <div className="absolute inset-2">
          <XtermTerminal
            key={connection.key}
            label={t("terminal")}
            lineHeight={1.4}
            connect={() =>
              labSocket(connection.url, {
                onReady: () => {
                  attempts.current = 0;
                  setAttempt(0);
                  setState("open");
                },
                onClosing: ({ reason, inSeconds }) => setClosing({ reason, inSeconds }),
                onClose,
              })
            }
          />
        </div>
      ) : null}
      {closing && state === "open" ? (
        <p
          role="status"
          className="bg-warning-soft text-14 text-warning-light rounded-input absolute inset-x-4 bottom-4 z-10 m-0 px-3 py-2"
        >
          {t(
            `term.closing.${closing.reason === "idle" || closing.reason === "session_ended" ? closing.reason : "shutdown"}`,
            {
              n: closing.inSeconds,
            },
          )}
        </p>
      ) : null}
      {state === "reconnecting" ? (
        <LabReconnecting>{t("term.reconnecting", { n: attempt, total: RETRIES })}</LabReconnecting>
      ) : null}
      {state === "closed" ? (
        <div className="bg-code absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 p-6 text-center">
          <p role="status" className="text-15 text-body m-0">
            {closedText}
          </p>
          {closed !== "ended" && closed !== "noSession" ? (
            <Button size="compact" className="px-[19px] font-semibold" onClick={reconnect}>
              {t("term.reconnect")}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
