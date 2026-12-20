import type { Schemas } from "@kubesec/api-client";
import type { TerminalSocket } from "@kubesec/ui/terminal";

type ServerMessage = Schemas["TerminalServerMessage"];
type ClientMessage = Schemas["TerminalClientMessage"];

/** What the terminal tells its screen. */
export type LabSocketEvents = {
  onReady: (message: Extract<ServerMessage, { type: "ready" }>) => void;
  onClosing: (message: Extract<ServerMessage, { type: "closing" }>) => void;
  /** The gateway (or the network) closed the socket; not called when the page closed it. */
  onClose: (code: number) => void;
};

/** Seconds between pings, which keep an idle connection open through proxies (D-124). */
export const PING_SECONDS = 25;

/** Close codes of the gateway (labs::terminal). */
export const CLOSE = {
  badTicket: 4401,
  forbidden: 4403,
  noSession: 4404,
  idle: 4408,
  replaced: 4409,
  ended: 4410,
  goingAway: 1001,
  abnormal: 1006,
  error: 1011,
} as const;

/** Codes after which a new ticket and a new connection may work at once. */
export const RECONNECTABLE: number[] = [CLOSE.badTicket, CLOSE.goingAway, CLOSE.abnormal];

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * The lab gateway's WebSocket as the terminal component's socket: binary frames carry the
 * terminal's bytes both ways (decoded as a UTF-8 stream, so a character split over two frames
 * survives), text frames carry the JSON control messages. Input and the size wait for `ready`.
 */
export function labSocket(url: string, events: LabSocketEvents): TerminalSocket {
  const ws = new WebSocket(url);
  ws.binaryType = "arraybuffer";
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  const listeners = new Set<(event: { data: string }) => void>();
  let ready = false;
  let closedHere = false;
  let size: { cols: number; rows: number } | null = null;

  const control = (message: ClientMessage) => ws.send(JSON.stringify(message));
  const sendSize = () => {
    if (ready && size && ws.readyState === WebSocket.OPEN) control({ type: "resize", ...size });
  };
  const ping = setInterval(() => {
    if (ws.readyState === WebSocket.OPEN) control({ type: "ping" });
  }, PING_SECONDS * 1000);

  ws.addEventListener("message", (event: MessageEvent<ArrayBuffer | string>) => {
    if (typeof event.data !== "string") {
      const data = decoder.decode(new Uint8Array(event.data), { stream: true });
      if (data) listeners.forEach((listener) => listener({ data }));
      return;
    }
    let message: ServerMessage;
    try {
      message = JSON.parse(event.data) as ServerMessage;
    } catch {
      return;
    }
    if (message.type === "ready") {
      ready = true;
      sendSize();
      events.onReady(message);
    } else if (message.type === "closing") {
      events.onClosing(message);
    }
  });
  ws.addEventListener("close", (event) => {
    clearInterval(ping);
    if (!closedHere) events.onClose(event.code);
  });

  return {
    get readyState() {
      return ws.readyState;
    },
    send(data) {
      if (!ready || ws.readyState !== WebSocket.OPEN) return;
      ws.send(typeof data === "string" ? encoder.encode(data) : data);
    },
    close() {
      closedHere = true;
      clearInterval(ping);
      ws.close(1000);
    },
    resize(cols, rows) {
      size = { cols: clamp(cols, 10, 500), rows: clamp(rows, 5, 200) };
      sendSize();
    },
    addEventListener(type: "open" | "close" | "message", listener: never) {
      if (type === "message") listeners.add(listener);
      else ws.addEventListener(type, listener);
    },
    removeEventListener(type: string, listener: never) {
      if (type === "message") listeners.delete(listener);
      else ws.removeEventListener(type, listener);
    },
  };
}
