import { describe, expect, it } from "vitest";
import { fileSize, liveInstance, nextEvent, retryAfterSeconds, takesFlags } from "../lib/ctf";

const event = (state: "scheduled" | "running" | "frozen" | "finished", startsAt: string) => ({
  state,
  startsAt,
});

describe("nextEvent", () => {
  it("is the event that runs now, also with a frozen board", () => {
    const running = event("frozen", "2026-01-02T00:00:00Z");
    expect(nextEvent([event("scheduled", "2026-01-01T00:00:00Z"), running])).toBe(running);
  });

  it("is otherwise the next one to start, and never a finished one", () => {
    const soon = event("scheduled", "2026-02-01T00:00:00Z");
    const later = event("scheduled", "2026-03-01T00:00:00Z");
    expect(nextEvent([later, event("finished", "2025-01-01T00:00:00Z"), soon])).toBe(soon);
    expect(nextEvent([event("finished", "2025-01-01T00:00:00Z")])).toBeNull();
    expect(nextEvent([])).toBeNull();
  });
});

describe("flags and instances", () => {
  it("takes flags while the event runs, frozen or not", () => {
    expect(takesFlags("running")).toBe(true);
    expect(takesFlags("frozen")).toBe(true);
    expect(takesFlags("scheduled")).toBe(false);
    expect(takesFlags("finished")).toBe(false);
  });

  it("opens an instance only while its session is alive", () => {
    expect(liveInstance({ sessionId: "s1", state: "ready" })).toBe("s1");
    expect(liveInstance({ sessionId: "s1", state: "expired" })).toBeNull();
    expect(liveInstance({ sessionId: null, state: null })).toBeNull();
    expect(liveInstance(null)).toBeNull();
  });

  it("waits as long as Retry-After says, a minute when it says nothing usable", () => {
    expect(retryAfterSeconds("12")).toBe(12);
    expect(retryAfterSeconds("0.2")).toBe(1);
    expect(retryAfterSeconds(null)).toBe(60);
    expect(retryAfterSeconds("soon")).toBe(60);
    expect(retryAfterSeconds("-3")).toBe(60);
  });
});

describe("fileSize", () => {
  it("uses binary units", () => {
    expect(fileSize(300)).toEqual({ value: 300, unit: "b" });
    expect(fileSize(12 * 1024)).toEqual({ value: 12, unit: "kb" });
    expect(fileSize(1.44 * 1024 * 1024)).toEqual({ value: 1.4, unit: "mb" });
  });
});
