"use server";

import { isApiError, unwrap, type Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { revalidateLocalized } from "@/lib/revalidate";
import { api, submit } from "@/lib/api";
import { tashkentTime } from "@/lib/classroom";
import { routes } from "@/lib/routes";

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

export type Ticket = { ok: true; url: string } | { ok: false; reason: "denied" | "unavailable" };

/**
 * A single-use ticket for the chat socket (D-73): the access token stays on the server, the
 * browser gets only the socket address. Signed-out viewers of public lessons may ask too;
 * without an answer the chat stays on the history of the page.
 */
export async function chatTicket(lessonId: string): Promise<Ticket> {
  try {
    const client = await api();
    const ticket = await unwrap(
      client.POST("/api/v1/live/{id}/chat/ticket", { params: { path: { id: lessonId } } }),
    );
    return { ok: true, url: ticket.url };
  } catch (error) {
    if (isApiError(error) && [401, 403, 404].includes(error.status)) {
      return { ok: false, reason: "denied" };
    }
    if (isApiError(error)) return { ok: false, reason: "unavailable" };
    throw error;
  }
}

export async function setReminder(lessonId: string, on: boolean): Promise<ActionResult> {
  const params = { params: { path: { id: lessonId } } };
  const result = await submit((client) =>
    on
      ? client.PUT("/api/v1/live/{id}/reminder", params)
      : client.DELETE("/api/v1/live/{id}/reminder", params),
  );
  if (result.ok) {
    revalidateLocalized(routes.live);
    revalidateLocalized(routes.liveLesson(lessonId));
  }
  return result;
}

const afterLesson = (value: string): Schemas["VideoAfterLesson"] | null =>
  value === "private" || value === "unlisted" ? value : null;

const changed = (lessonId: string) => {
  revalidateLocalized(routes.studio(lessonId));
  revalidateLocalized(routes.liveLesson(lessonId));
  revalidateLocalized(routes.live);
};

export async function startLesson(lessonId: string): Promise<ActionResult> {
  const result = await submit((client) =>
    client.POST("/api/v1/live/{id}/start", { params: { path: { id: lessonId } } }),
  );
  if (result.ok) changed(lessonId);
  return result;
}

export async function endLesson(lessonId: string): Promise<ActionResult> {
  const result = await submit((client) =>
    client.POST("/api/v1/live/{id}/end", { params: { path: { id: lessonId } } }),
  );
  if (result.ok) changed(lessonId);
  return result;
}

export async function updateSettings(
  lessonId: string,
  patch: Schemas["LecturePatch"],
): Promise<ActionResult> {
  const result = await submit((client) =>
    client.PATCH("/api/v1/live/{id}", { params: { path: { id: lessonId } }, body: patch }),
  );
  if (result.ok) changed(lessonId);
  return result;
}

/** What the lesson's YouTube video becomes after the lesson; `null`: the platform's setting. */
export async function chooseVideo(
  lessonId: string,
  afterLesson: Schemas["VideoAfterLesson"] | null,
): Promise<ActionResult> {
  const result = await submit((client) =>
    client.PUT("/api/v1/live/{id}/video", {
      params: { path: { id: lessonId } },
      body: { afterLesson },
    }),
  );
  if (result.ok) changed(lessonId);
  return result;
}

/** "Hide on YouTube". On air the API first answers `lesson-on-air`; `confirmLive` is the second yes. */
export async function hideVideo(lessonId: string, confirmLive: boolean): Promise<ActionResult> {
  const result = await submit((client) =>
    client.POST("/api/v1/live/{id}/video/hide", {
      params: { path: { id: lessonId } },
      body: { confirmLive },
    }),
  );
  if (result.ok) changed(lessonId);
  return result;
}

/**
 * The stream key, for the lesson's teacher. It goes to the browser's memory only (the studio
 * keeps it in component state and drops it when hidden); the answer is `no-store` and never
 * revalidated into a page.
 */
export async function revealStreamKey(
  lessonId: string,
  rotate: boolean,
): Promise<ActionResult<Schemas["StreamKey"]>> {
  return submit((client) =>
    rotate
      ? client.POST("/api/v1/live/{id}/stream-key/rotate", { params: { path: { id: lessonId } } })
      : client.POST("/api/v1/live/{id}/stream-key", { params: { path: { id: lessonId } } }),
  );
}

export async function setQuestionStatus(
  lessonId: string,
  questionId: string,
  status: Schemas["QuestionStatus"],
): Promise<ActionResult> {
  return submit((client) =>
    client.PUT("/api/v1/live/{id}/questions/{question_id}/status", {
      params: { path: { id: lessonId, question_id: questionId } },
      body: { status },
    }),
  );
}

export async function deleteChatMessage(
  lessonId: string,
  messageId: string,
): Promise<ActionResult> {
  return submit((client) =>
    client.DELETE("/api/v1/live/{id}/chat/messages/{message_id}", {
      params: { path: { id: lessonId, message_id: messageId } },
    }),
  );
}

export async function pinChatMessage(
  lessonId: string,
  messageId: string | null,
): Promise<ActionResult> {
  return submit((client) =>
    messageId
      ? client.PUT("/api/v1/live/{id}/chat/pin", {
          params: { path: { id: lessonId } },
          body: { messageId },
        })
      : client.DELETE("/api/v1/live/{id}/chat/pin", { params: { path: { id: lessonId } } }),
  );
}

export async function muteViewer(
  lessonId: string,
  userId: string,
  minutes: number | null,
): Promise<ActionResult> {
  return submit((client) =>
    client.PUT("/api/v1/live/{id}/chat/mutes/{user_id}", {
      params: { path: { id: lessonId, user_id: userId } },
      body: { minutes },
    }),
  );
}

/** A teacher schedules a lesson (access `class` when a class is picked). */
export async function scheduleLesson(
  _previous: ActionResult<Schemas["LiveLesson"]> | null,
  form: FormData,
): Promise<ActionResult<Schemas["LiveLesson"]>> {
  const title = text(form, "title");
  const startsAt = tashkentTime(text(form, "startsAt"));
  const provider = text(form, "provider");
  const classId = text(form, "classId") || null;
  if (!title || !startsAt || (provider !== "youtube" && provider !== "bbb")) {
    return { ok: false, error: "validation" };
  }
  const result = await submit((client) =>
    client.POST("/api/v1/live", {
      body: {
        title,
        startsAt: new Date(startsAt).toISOString(),
        durationMin: Number(text(form, "durationMin")) || 90,
        provider,
        classId,
        access: classId ? "class" : "public",
        description: text(form, "description") || null,
        videoAfterLesson: afterLesson(text(form, "videoAfterLesson")),
      },
    }),
  );
  if (result.ok) {
    revalidateLocalized(routes.live);
    if (classId) revalidateLocalized(routes.classPage(classId));
  }
  return result;
}

/** How to watch now: the embed address (YouTube) or a single-use link to the room (BigBlueButton, 60 s). */
export async function joinInfo(lessonId: string): Promise<ActionResult<Schemas["LiveJoin"]>> {
  return submit((client) =>
    client.GET("/api/v1/live/{id}/join", { params: { path: { id: lessonId } } }),
  );
}

/** The recording's address once the lesson has one. */
export async function recordingInfo(
  lessonId: string,
): Promise<ActionResult<Schemas["LiveRecording"]>> {
  return submit((client) =>
    client.GET("/api/v1/live/{id}/recording", { params: { path: { id: lessonId } } }),
  );
}
