"use server";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { change, submit } from "@/lib/api";
import { text } from "@/lib/form";
import { fromTashkent } from "@/lib/time";

const byId = (id: string) => ({ params: { path: { id } } });
const TEACHER_PAGE = 20;

/** "Dars rejalashtirish": a lesson for a teacher on one of the available providers. */
export async function scheduleLive(form: FormData): Promise<ActionResult> {
  const provider = text(form, "provider");
  const startsAt = text(form, "startsAt");
  const title = text(form, "title");
  const teacherId = text(form, "teacherId");
  if (!title || !startsAt || !teacherId || (provider !== "youtube" && provider !== "bbb")) {
    return { ok: false, error: "validation" };
  }
  const classId = text(form, "classId");
  return change((api) =>
    api.POST("/api/v1/admin/live", {
      body: {
        title,
        teacherId,
        provider,
        startsAt: fromTashkent(startsAt),
        durationMin: Number(text(form, "durationMin")) || 90,
        classId: classId || null,
        access: classId ? "class" : "public",
        description: text(form, "description") || null,
      },
    }),
  );
}

/** One page of teachers for the schedule form: name or e-mail contains `q`; nothing changes. */
export async function findTeachers(
  q: string,
  cursor?: string,
): Promise<ActionResult<Schemas["Page_AdminTeacher"]>> {
  const query = { q: q.trim() || undefined, cursor, limit: TEACHER_PAGE };
  return submit((api) => api.GET("/api/v1/admin/teachers", { params: { query } }));
}

export async function cancelLive(id: string): Promise<ActionResult> {
  return change((api) => api.POST("/api/v1/admin/live/{id}/cancel", byId(id)));
}

export async function startLive(id: string): Promise<ActionResult> {
  return change((api) => api.POST("/api/v1/admin/live/{id}/start", byId(id)));
}

export async function endLive(id: string): Promise<ActionResult> {
  return change((api) => api.POST("/api/v1/admin/live/{id}/end", byId(id)));
}

/** Where Google asks for the channel's permission (the page goes there). */
export async function connectYoutube(): Promise<ActionResult<Schemas["YoutubeAuthorization"]>> {
  return change((api) => api.POST("/api/v1/admin/live/youtube/connect"));
}

export async function disconnectYoutube(): Promise<ActionResult> {
  return change((api) => api.DELETE("/api/v1/admin/live/youtube"));
}

/** Google sent the admin back with `code` and `state`: the API trades them for the channel. */
export async function completeYoutube(code: string, state: string): Promise<ActionResult> {
  return change((api) =>
    api.POST("/api/v1/admin/live/youtube/callback", { body: { code, state } }),
  );
}
