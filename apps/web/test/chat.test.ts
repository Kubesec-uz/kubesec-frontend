import type { Schemas } from "@kubesec/api-client";
import { describe, expect, it } from "vitest";
import {
  backoff,
  chatReducer,
  initialChat,
  isMuted,
  onClose,
  type ChatState,
  type ServerMessage,
} from "../lib/chat";

const author = (id: string, role: Schemas["ChatRole"] = "viewer"): Schemas["ChatAuthor"] => ({
  id,
  name: id,
  role,
});
const message = (id: string, text = id) => ({ id, text, author: author("u"), sentAt: "t" });
const question = (id: string, votes: number, askedAt = "2026-12-16T10:00:00Z") =>
  ({
    id,
    votes,
    askedAt,
    text: id,
    author: author("u"),
    status: "approved",
    voted: false,
  }) as Schemas["ChatQuestion"];

const welcome: ServerMessage = {
  type: "welcome",
  canModerate: false,
  canPost: true,
  history: [message("m1"), message("m2")],
  pinned: message("p"),
  questions: [question("q1", 1)],
  state: "live",
  viewers: 7,
  you: author("me"),
};
const apply = (state: ChatState, ...messages: ServerMessage[]) =>
  messages.reduce((s, m) => chatReducer(s, { type: "server", message: m }), state);
const start = () => initialChat("scheduled");

describe("welcome", () => {
  it("replaces everything with the server's view, also after a reconnect", () => {
    const first = apply(start(), welcome);
    expect(first).toMatchObject({
      connection: "open",
      viewers: 7,
      lesson: "live",
      canPost: true,
      pinned: { id: "p" },
    });
    expect(first.lines.map((l) => l.id)).toEqual(["m1", "m2"]);
    const again = apply(
      first,
      { type: "message", message: message("m3") },
      { ...welcome, history: [message("m9")] },
    );
    expect(again.lines.map((l) => l.id)).toEqual(["m9"]);
  });
});

describe("messages", () => {
  const open = () => apply(start(), welcome);

  it("appends new messages once and drops deleted ones and a deleted pin", () => {
    let state = apply(
      open(),
      { type: "message", message: message("m3") },
      { type: "message", message: message("m3") },
    );
    expect(state.lines.map((l) => l.id)).toEqual(["m1", "m2", "m3"]);
    state = apply(state, { type: "deleted", messageId: "m2" }, { type: "deleted", messageId: "p" });
    expect(state.lines.map((l) => l.id)).toEqual(["m1", "m3"]);
    expect(state.pinned).toBeNull();
  });

  it("shows a sent message as pending until the ack gives it its id", () => {
    let state = chatReducer(open(), { type: "sent", clientId: "c1", text: "salom", sentAt: "t" });
    expect(state.lines.at(-1)).toMatchObject({
      pending: true,
      text: "salom",
      author: { id: "me" },
    });
    state = apply(state, { type: "ack", clientId: "c1", id: "m10" });
    expect(state.lines.at(-1)).toMatchObject({ id: "m10", pending: false });
  });

  it("does not show a message twice when the broadcast comes before or after the ack", () => {
    const sent = chatReducer(open(), { type: "sent", clientId: "c1", text: "x", sentAt: "t" });
    const before = apply(
      sent,
      { type: "message", message: message("m10", "x") },
      { type: "ack", clientId: "c1", id: "m10" },
    );
    expect(before.lines.filter((l) => l.id === "m10")).toHaveLength(1);
    expect(before.lines.some((l) => l.pending)).toBe(false);
    const after = apply(
      sent,
      { type: "ack", clientId: "c1", id: "m10" },
      { type: "message", message: message("m10", "x") },
    );
    expect(after.lines.filter((l) => l.id === "m10")).toHaveLength(1);
  });

  it("removes a refused message and keeps the reason", () => {
    const sent = chatReducer(open(), { type: "sent", clientId: "c1", text: "x", sentAt: "t" });
    const state = apply(sent, {
      type: "error",
      clientId: "c1",
      code: "rate_limited",
      retryAfterMs: 800,
    });
    expect(state.lines.some((l) => l.pending)).toBe(false);
    expect(state.error).toEqual({ code: "rate_limited", retryAfterMs: 800 });
    expect(chatReducer(state, { type: "dismiss-error" }).error).toBeNull();
  });

  it("cannot send before the welcome says who you are", () => {
    expect(
      chatReducer(start(), { type: "sent", clientId: "c", text: "x", sentAt: "t" }).lines,
    ).toEqual([]);
  });
});

describe("questions", () => {
  it("keeps them by votes, then by age, and updates in place", () => {
    let state = apply(
      start(),
      { type: "question", question: question("a", 1, "2026-12-16T10:00:00Z") },
      { type: "question", question: question("b", 3) },
      { type: "question", question: question("c", 1, "2026-12-16T09:00:00Z") },
    );
    expect(state.questions.map((q) => q.id)).toEqual(["b", "c", "a"]);
    state = apply(state, { type: "question", question: question("a", 5) });
    expect(state.questions.map((q) => q.id)).toEqual(["a", "b", "c"]);
    state = apply(state, { type: "question_removed", questionId: "b" });
    expect(state.questions.map((q) => q.id)).toEqual(["a", "c"]);
  });
});

describe("lesson state, viewers and mutes", () => {
  it("follows the server", () => {
    const state = apply(
      start(),
      { type: "state", state: "ended" },
      { type: "viewers", count: 12 },
      { type: "muted", until: "2026-12-16T10:05:00Z" },
      { type: "pinned", message: message("p2") },
      { type: "pong" },
    );
    expect(state).toMatchObject({ lesson: "ended", viewers: 12, pinned: { id: "p2" } });
    expect(isMuted(state, Date.parse("2026-12-16T10:00:00Z"))).toBe(true);
    expect(isMuted(state, Date.parse("2026-12-16T10:06:00Z"))).toBe(false);
    expect(isMuted(initialChat("live"), 0)).toBe(false);
  });
});

describe("connection", () => {
  it("reconnects on 1001 and abnormal closes, stops on the server's final answers", () => {
    expect([1001, 1006, 1011].map(onClose)).toEqual(["reconnect", "reconnect", "reconnect"]);
    expect([1000, 4401, 4403, 4404, 4410, 4429].map(onClose)).toEqual(Array(6).fill("stop"));
    expect([0, 1, 2, 3, 6].map(backoff)).toEqual([1000, 2000, 4000, 8000, 15000]);
  });

  it("remembers why it closed", () => {
    const state = chatReducer(start(), {
      type: "connection",
      connection: "closed",
      closedWith: 4403,
    });
    expect(state).toMatchObject({ connection: "closed", closedWith: 4403 });
    expect(
      chatReducer(state, { type: "connection", connection: "connecting" }).closedWith,
    ).toBeNull();
  });
});
