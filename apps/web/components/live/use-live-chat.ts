"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";
import { chatTicket } from "@/lib/actions/live";
import {
  backoff,
  chatReducer,
  initialChat,
  onClose,
  type ChatMessage,
  type ClientMessage,
  type ServerMessage,
} from "@/lib/chat";
import type { Schemas } from "@kubesec/api-client";

const PING_MS = 25_000;

const parse = (data: unknown): ServerMessage | null => {
  if (typeof data !== "string") return null;
  try {
    const value: unknown = JSON.parse(data);
    return value && typeof value === "object" && "type" in value ? (value as ServerMessage) : null;
  } catch {
    return null;
  }
};

/**
 * The chat socket of a lesson (D-73): a server action gives a single-use ticket, the browser
 * opens the address in it. 1001 and abnormal closes reconnect with a fresh ticket after a
 * growing pause; the server's own close codes (4401, 4403, 4404, 4410, 4429) are final.
 */
export function useLiveChat({
  lessonId,
  state,
  history,
  enabled,
}: {
  lessonId: string;
  state: Schemas["LectureState"];
  history: ChatMessage[];
  enabled: boolean;
}) {
  const [chat, dispatch] = useReducer(chatReducer, undefined, () => initialChat(state, history));
  const socket = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    let attempt = 0;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let ping: ReturnType<typeof setInterval> | undefined;

    const again = () => {
      dispatch({ type: "connection", connection: "reconnecting" });
      retry = setTimeout(open, backoff(attempt++));
    };

    async function open() {
      const ticket = await chatTicket(lessonId);
      if (stopped) return;
      if (!ticket.ok) {
        if (ticket.reason === "denied") {
          dispatch({ type: "connection", connection: "closed", closedWith: 4401 });
        } else again();
        return;
      }
      const ws = new WebSocket(ticket.url);
      socket.current = ws;
      ws.onopen = () => {
        attempt = 0;
        ping = setInterval(() => ws.send(JSON.stringify({ type: "ping" })), PING_MS);
      };
      ws.onmessage = (event) => {
        const message = parse(event.data);
        if (message) dispatch({ type: "server", message });
      };
      ws.onclose = (event) => {
        clearInterval(ping);
        if (stopped) return;
        if (onClose(event.code) === "stop") {
          dispatch({ type: "connection", connection: "closed", closedWith: event.code });
        } else again();
      };
    }

    void open();
    return () => {
      stopped = true;
      clearTimeout(retry);
      clearInterval(ping);
      socket.current?.close(1000);
      socket.current = null;
    };
  }, [lessonId, enabled]);

  const send = useCallback((message: ClientMessage) => {
    if (socket.current?.readyState !== WebSocket.OPEN) return false;
    socket.current.send(JSON.stringify(message));
    return true;
  }, []);

  const post = useCallback(
    (type: "send" | "ask", text: string) => {
      const clientId = crypto.randomUUID();
      if (type === "send") {
        dispatch({ type: "sent", clientId, text, sentAt: new Date().toISOString() });
      }
      return send({ type, clientId, text });
    },
    [send],
  );

  const vote = useCallback((questionId: string) => send({ type: "vote", questionId }), [send]);
  /** What a lesson-state action (start, end) answered, before the socket tells it. */
  const setLesson = useCallback(
    (next: Schemas["LectureState"]) =>
      dispatch({ type: "server", message: { type: "state", state: next } }),
    [],
  );
  return { chat, post, vote, setLesson, dismissError: () => dispatch({ type: "dismiss-error" }) };
}
