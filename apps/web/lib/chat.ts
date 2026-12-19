import type { Schemas } from "@kubesec/api-client";

export type ChatMessage = Schemas["ChatMessage"];
export type ChatQuestion = Schemas["ChatQuestion"];
export type ChatAuthor = Schemas["ChatAuthor"];
export type ServerMessage = Schemas["ChatServerMessage"];
export type ClientMessage = Schemas["ChatClientMessage"];

/** A message in the list: sent by this browser and waiting for the server's `ack` while `pending`. */
export type Line = ChatMessage & { clientId?: string; pending?: boolean };

export type Connection = "connecting" | "open" | "reconnecting" | "closed";

export type ChatState = {
  connection: Connection;
  /** Why the socket closed for good: the close code of the server (4401, 4403, 4404, 4410, 4429). */
  closedWith: number | null;
  lines: Line[];
  pinned: ChatMessage | null;
  questions: ChatQuestion[];
  viewers: number | null;
  lesson: Schemas["LectureState"];
  canPost: boolean;
  canModerate: boolean;
  mutedUntil: string | null;
  you: ChatAuthor | null;
  /** The last `error` message of the server, shown next to the input. */
  error: { code: Schemas["ChatErrorCode"]; retryAfterMs: number | null } | null;
};

export type ChatAction =
  | { type: "server"; message: ServerMessage }
  | { type: "connection"; connection: Connection; closedWith?: number | null }
  | { type: "sent"; clientId: string; text: string; sentAt: string }
  | { type: "dismiss-error" };

export const initialChat = (
  lesson: Schemas["LectureState"],
  history: ChatMessage[] = [],
): ChatState => ({
  connection: "connecting",
  closedWith: null,
  lines: history,
  pinned: null,
  questions: [],
  viewers: null,
  lesson,
  canPost: false,
  canModerate: false,
  mutedUntil: null,
  you: null,
  error: null,
});

/** Messages kept in memory; older ones are dropped, as a long lesson would grow without end. */
export const MAX_LINES = 500;

const trim = (lines: Line[]) => (lines.length > MAX_LINES ? lines.slice(-MAX_LINES) : lines);

/** Questions in the order of the panel: most votes first, then the oldest. */
export const sortQuestions = (questions: ChatQuestion[]) =>
  [...questions].sort((a, b) => b.votes - a.votes || Date.parse(a.askedAt) - Date.parse(b.askedAt));

export function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case "connection":
      return {
        ...state,
        connection: action.connection,
        closedWith: action.closedWith ?? (action.connection === "closed" ? state.closedWith : null),
      };
    case "dismiss-error":
      return { ...state, error: null };
    case "sent": {
      if (!state.you) return state;
      const line: Line = {
        id: `pending-${action.clientId}`,
        clientId: action.clientId,
        pending: true,
        author: state.you,
        sentAt: action.sentAt,
        text: action.text,
      };
      return { ...state, error: null, lines: trim([...state.lines, line]) };
    }
    case "server":
      return server(state, action.message);
  }
}

function server(state: ChatState, message: ServerMessage): ChatState {
  switch (message.type) {
    case "welcome":
      return {
        ...state,
        connection: "open",
        closedWith: null,
        lines: message.history,
        pinned: message.pinned ?? null,
        questions: message.questions,
        viewers: message.viewers,
        lesson: message.state,
        canPost: message.canPost,
        canModerate: message.canModerate,
        mutedUntil: message.mutedUntil ?? null,
        you: message.you ?? null,
        error: null,
      };
    case "ack": {
      // The broadcast may have come first: then the pending line is only a duplicate.
      const known = state.lines.some((line) => line.id === message.id);
      return {
        ...state,
        lines: state.lines.flatMap((line) => {
          if (line.clientId !== message.clientId || !line.pending) return [line];
          return known ? [] : [{ ...line, id: message.id, pending: false }];
        }),
      };
    }
    case "message":
      if (state.lines.some((line) => line.id === message.message.id)) return state;
      return { ...state, lines: trim([...state.lines, message.message]) };
    case "deleted":
      return {
        ...state,
        lines: state.lines.filter((line) => line.id !== message.messageId),
        pinned: state.pinned?.id === message.messageId ? null : state.pinned,
      };
    case "pinned":
      return { ...state, pinned: message.message ?? null };
    case "question": {
      const rest = state.questions.filter(({ id }) => id !== message.question.id);
      return { ...state, questions: sortQuestions([...rest, message.question]) };
    }
    case "question_removed":
      return { ...state, questions: state.questions.filter(({ id }) => id !== message.questionId) };
    case "muted":
      return { ...state, mutedUntil: message.until ?? null };
    case "viewers":
      return { ...state, viewers: message.count };
    case "state":
      return { ...state, lesson: message.state };
    case "error":
      return {
        ...state,
        error: { code: message.code, retryAfterMs: message.retryAfterMs ?? null },
        // What the server refused is not in the chat: its pending line goes.
        lines: message.clientId
          ? state.lines.filter((line) => line.clientId !== message.clientId || !line.pending)
          : state.lines,
      };
    case "pong":
      return state;
  }
}

/** Whether `mutedUntil` still holds at `now`; no end date = muted until a moderator lifts it. */
export const isMuted = (state: Pick<ChatState, "mutedUntil" | "you">, now: number) =>
  state.mutedUntil !== null && (state.mutedUntil === "" || Date.parse(state.mutedUntil) > now);

/** What happens when the socket closes with `code`. */
export type CloseAction = "reconnect" | "stop";

/**
 * 1001 (the server goes away) and an abnormal close (1006, no code) reconnect with a fresh
 * ticket; 4401/4403/4404/4410 are final answers; 4429 (too many sockets) is final for this tab.
 */
export function onClose(code: number): CloseAction {
  if (code === 1000) return "stop";
  if (code >= 4000) return "stop";
  return "reconnect";
}

/** Backoff for reconnects: 1 s, 2 s, 4 s … at most 15 s. */
export const backoff = (attempt: number) => Math.min(15_000, 1000 * 2 ** attempt);
