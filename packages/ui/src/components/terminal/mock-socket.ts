/**
 * A stand-in for the lab terminal WebSocket until the backend exists.
 * It implements the part of the WebSocket API the terminal uses (readyState, send, close,
 * addEventListener for open/message/close), so swapping in `new WebSocket(url)` later is a
 * one-line change. It behaves like a tiny line-buffered shell: it echoes keystrokes and
 * answers known commands with canned output.
 */
export type TerminalSocket = Pick<WebSocket, "readyState" | "send" | "close"> & {
  addEventListener(type: "open" | "close", listener: () => void): void;
  addEventListener(type: "message", listener: (event: { data: string }) => void): void;
  removeEventListener(type: string, listener: (...args: never[]) => void): void;
  /** Told the terminal's size after it fits its box and whenever that changes (the lab gateway). */
  resize?(cols: number, rows: number): void;
};

export type MockShellOptions = {
  /** Shown before each command, e.g. "student@lab:~$ ". */
  prompt: string;
  /** Output per exact command line. Lines are joined with CRLF by the shell. */
  commands?: Record<string, string>;
  /** Printed when a command is unknown; `{cmd}` is replaced. */
  unknown?: string;
  /** Simulated connection delay in ms. */
  latency?: number;
  /**
   * Commands shown as already run when the terminal opens (a design's transcript). `display`
   * is the line as typed, e.g. split with a "\\" continuation; the output comes from `commands`.
   */
  history?: { command: string; display?: string }[];
  /** Told every command that runs, the transcript's included (the lab's mock checker). */
  onCommand?: (command: string) => void;
};

const OPEN = 1;
const CLOSED = 3;
const BLUE = "\x1b[38;2;96;165;250m"; // design accent #60A5FA
const RESET = "\x1b[0m";

export function createMockShellSocket({
  prompt,
  commands = {},
  unknown = "{cmd}: command not found",
  latency = 150,
  history = [],
  onCommand,
}: MockShellOptions): TerminalSocket {
  const listeners: Record<string, Set<(e?: { data: string }) => void>> = {
    open: new Set(),
    message: new Set(),
    close: new Set(),
  };
  let line = "";
  const state = { readyState: 0 as number };

  const emit = (data: string) => listeners.message?.forEach((l) => l({ data }));
  const showPrompt = () => emit(`${BLUE}${prompt}${RESET}`);

  const output = (cmd: string) => {
    const trimmed = cmd.trim();
    if (trimmed === "clear") {
      emit("\x1b[2J\x1b[H");
    } else if (trimmed) {
      onCommand?.(trimmed);
      const out = commands[trimmed] ?? unknown.replace("{cmd}", trimmed.split(/\s+/)[0] ?? trimmed);
      emit(out.replace(/\r?\n/g, "\r\n") + "\r\n");
    }
  };

  const run = (cmd: string) => {
    output(cmd);
    showPrompt();
  };

  const timer = setTimeout(() => {
    state.readyState = OPEN;
    listeners.open?.forEach((l) => l());
    for (const { command, display } of history) {
      showPrompt();
      emit((display ?? command).replace(/\r?\n/g, "\r\n") + "\r\n");
      output(command);
    }
    showPrompt();
  }, latency);

  return {
    get readyState() {
      return state.readyState;
    },
    send(data: string | ArrayBufferLike | Blob | ArrayBufferView) {
      if (state.readyState !== OPEN || typeof data !== "string") return;
      for (const ch of data) {
        if (ch === "\r") {
          emit("\r\n");
          run(line);
          line = "";
        } else if (ch === "\x7f") {
          if (line) {
            line = line.slice(0, -1);
            emit("\b \b");
          }
        } else if (ch >= " ") {
          line += ch;
          emit(ch);
        }
      }
    },
    close() {
      clearTimeout(timer);
      state.readyState = CLOSED;
      listeners.close?.forEach((l) => l());
    },
    addEventListener(type: string, listener: (e?: { data: string }) => void) {
      listeners[type]?.add(listener);
    },
    removeEventListener(type: string, listener: (...args: never[]) => void) {
      listeners[type]?.delete(listener as (e?: { data: string }) => void);
    },
  } as TerminalSocket;
}
