import type { Schemas } from "@kubesec/api-client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { clock, newerRun, secondsLeft } from "../lib/lab-session";
import { labSocket } from "../lib/lab-terminal";

const run = (
  id: string,
  state: Schemas["CheckRunState"],
  results: number,
): Schemas["CheckRun"] => ({
  id,
  sessionId: "s",
  state,
  requestedAt: "2026-12-20T09:00:00Z",
  points: 0,
  maxPoints: 100,
  passed: false,
  results: Array.from({ length: results }, (_, i) => ({
    checkId: `c${i}`,
    status: "passed",
    points: 10,
    maxPoints: 10,
    message: "",
    durationMs: 1,
  })),
});

describe("lab session", () => {
  it("keeps the run that got further, whichever arrives last", () => {
    const done = run("a", "done", 3);
    expect(newerRun(done, run("a", "running", 0))).toBe(done);
    expect(newerRun(run("a", "running", 1), done)).toBe(done);
    const next = run("b", "running", 0);
    expect(newerRun(done, next)).toBe(next);
    expect(newerRun(null, null)).toBeNull();
  });

  it("counts the time left only while the environment is usable", () => {
    const now = Date.parse("2026-12-20T09:00:00Z");
    const session = { state: "ready", expiresAt: "2026-12-20T09:10:30Z" } as Schemas["LabSession"];
    expect(secondsLeft(session, now)).toBe(630);
    expect(secondsLeft({ ...session, state: "expired" }, now)).toBeNull();
    expect(secondsLeft({ ...session, expiresAt: "2026-12-20T08:00:00Z" }, now)).toBe(0);
    expect(clock(630)).toBe("10:30");
    expect(clock(3725)).toBe("1:02:05");
  });
});

/** Just enough of a WebSocket for the adapter. */
class FakeSocket extends EventTarget {
  static OPEN = 1;
  static last: FakeSocket;
  readyState = 1;
  binaryType = "blob";
  sent: (string | Uint8Array)[] = [];
  constructor(readonly url: string) {
    super();
    FakeSocket.last = this;
  }
  send(data: string | Uint8Array) {
    this.sent.push(data);
  }
  close(code: number) {
    this.readyState = 3;
    this.dispatchEvent(Object.assign(new Event("close"), { code }));
  }
  receive(data: string | ArrayBuffer) {
    this.dispatchEvent(new MessageEvent("message", { data }));
  }
}

describe("lab terminal socket", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("waits for ready, then sends the size as JSON and keystrokes as bytes", () => {
    vi.stubGlobal("WebSocket", FakeSocket);
    const events = { onReady: vi.fn(), onClosing: vi.fn(), onClose: vi.fn() };
    const socket = labSocket("ws://gateway.test/terminal/v1/sessions/s?ticket=t", events);
    const ws = FakeSocket.last;
    expect(ws.binaryType).toBe("arraybuffer");
    socket.resize?.(1000, 2);
    socket.send("ls");
    expect(ws.sent).toEqual([]);

    ws.receive(JSON.stringify({ type: "ready", idleTimeoutSeconds: 900, readOnly: false }));
    expect(events.onReady).toHaveBeenCalled();
    // The size is clamped to what the gateway accepts (10–500 columns, 5–200 rows).
    expect(ws.sent).toEqual([JSON.stringify({ type: "resize", cols: 500, rows: 5 })]);
    socket.send("ls\r");
    expect(new TextDecoder().decode(ws.sent[1] as Uint8Array)).toBe("ls\r");

    // A character split over two frames comes out whole.
    const output: string[] = [];
    socket.addEventListener("message", ({ data }) => output.push(data));
    const bytes = new TextEncoder().encode("oʻ");
    ws.receive(bytes.slice(0, 2).buffer);
    ws.receive(bytes.slice(2).buffer);
    expect(output.join("")).toBe("oʻ");

    ws.receive(JSON.stringify({ type: "closing", reason: "idle", inSeconds: 30 }));
    expect(events.onClosing).toHaveBeenCalledWith({
      type: "closing",
      reason: "idle",
      inSeconds: 30,
    });
    ws.close(4408);
    expect(events.onClose).toHaveBeenCalledWith(4408);
  });

  it("does not report a close the page asked for", () => {
    vi.stubGlobal("WebSocket", FakeSocket);
    const events = { onReady: vi.fn(), onClosing: vi.fn(), onClose: vi.fn() };
    labSocket("ws://gateway.test/x", events).close();
    expect(events.onClose).not.toHaveBeenCalled();
  });
});
