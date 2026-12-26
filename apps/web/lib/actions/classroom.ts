"use server";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { revalidateLocalized } from "@/lib/revalidate";
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { submit } from "@/lib/api";
import { isTargetKind, normalizeCode, tashkentTime } from "@/lib/classroom";
import { isUuid } from "@/lib/params";
import { routes } from "@/lib/routes";

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

/** Joins by a typed code and opens the class. */
export async function joinByCode(
  _previous: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  const code = normalizeCode(text(form, "code"));
  if (!code) return { ok: false, error: "validation" };
  const result = await submit((api) => api.POST("/api/v1/classes/join", { body: { code } }));
  if (!result.ok) return result;
  redirect({ href: routes.classPage(result.data.id), locale: await getLocale() });
}

/** Creates a class (the creator becomes its teacher) and opens it. */
export async function createClass(
  _previous: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  const name = text(form, "name");
  if (!name) return { ok: false, error: "validation" };
  const result = await submit((api) =>
    api.POST("/api/v1/classes", {
      body: {
        name,
        subject: text(form, "subject") || null,
        group: text(form, "group") || null,
        description: text(form, "description") || null,
      },
    }),
  );
  if (!result.ok) return result;
  redirect({ href: routes.classPage(result.data.id), locale: await getLocale() });
}

export async function postAnnouncement(
  classId: string,
  _previous: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  const body = text(form, "body");
  if (!body) return { ok: false, error: "validation" };
  const result = await submit((api) =>
    api.POST("/api/v1/classes/{id}/announcements", {
      params: { path: { id: classId } },
      body: { body },
    }),
  );
  if (result.ok) revalidateLocalized(routes.classPage(classId));
  return result;
}

/** Changes the text of the caller's own announcement (backend D-258: the author only). */
export async function editAnnouncement(
  classId: string,
  announcementId: string,
  _previous: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  const body = text(form, "body");
  if (!body) return { ok: false, error: "validation" };
  const result = await submit((api) =>
    api.PATCH("/api/v1/classes/{id}/announcements/{announcement_id}", {
      params: { path: { id: classId, announcement_id: announcementId } },
      body: { body },
    }),
  );
  if (result.ok) revalidateLocalized(routes.classPage(classId));
  return result;
}

export async function deleteAnnouncement(
  classId: string,
  announcementId: string,
): Promise<ActionResult> {
  const result = await submit((api) =>
    api.DELETE("/api/v1/classes/{id}/announcements/{announcement_id}", {
      params: { path: { id: classId, announcement_id: announcementId } },
    }),
  );
  if (result.ok) revalidateLocalized(routes.classPage(classId));
  return result;
}

export async function createAssignment(
  classId: string,
  _previous: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  const kind = text(form, "kind");
  const targetId = text(form, "targetId");
  // A lab is named by its template id; a course, a lesson and a quiz lesson by a UUID (D-256).
  if (!isTargetKind(kind) || !targetId || (kind !== "lab" && !isUuid(targetId))) {
    return { ok: false, error: "validation", fields: ["targetId"] };
  }
  const due = text(form, "dueAt");
  const dueAt = due ? tashkentTime(due) : null;
  if (due && !dueAt) return { ok: false, error: "validation", fields: ["dueAt"] };
  const result = await submit((api) =>
    api.POST("/api/v1/classes/{id}/assignments", {
      params: { path: { id: classId } },
      body: { kind, targetId, dueAt, allowLate: form.get("allowLate") === "on" },
    }),
  );
  if (result.ok) revalidateLocalized(routes.classPage(classId));
  return result;
}

export async function deleteAssignment(classId: string, assignmentId: string) {
  const result = await submit((api) =>
    api.DELETE("/api/v1/classes/{id}/assignments/{assignment_id}", {
      params: { path: { id: classId, assignment_id: assignmentId } },
    }),
  );
  if (result.ok) revalidateLocalized(routes.classPage(classId));
  return result;
}

/** A new join code (the old one stops working). */
export async function rotateCode(classId: string): Promise<ActionResult<Schemas["JoinCode"]>> {
  const result = await submit((api) =>
    api.POST("/api/v1/classes/{id}/code", { params: { path: { id: classId } }, body: {} }),
  );
  if (result.ok) revalidateLocalized(routes.classPage(classId));
  return result;
}

export async function removeMember(classId: string, userId: string): Promise<ActionResult> {
  const result = await submit((api) =>
    api.DELETE("/api/v1/classes/{id}/members/{user_id}", {
      params: { path: { id: classId, user_id: userId } },
    }),
  );
  if (result.ok) revalidateLocalized(routes.classPage(classId));
  return result;
}

export async function changeRole(
  classId: string,
  userId: string,
  role: Schemas["MemberRole"],
): Promise<ActionResult> {
  const result = await submit((api) =>
    api.PUT("/api/v1/classes/{id}/members/{user_id}/role", {
      params: { path: { id: classId, user_id: userId } },
      body: { role },
    }),
  );
  if (result.ok) revalidateLocalized(routes.classPage(classId));
  return result;
}

export async function leaveClass(classId: string): Promise<ActionResult> {
  const result = await submit((api) =>
    api.POST("/api/v1/classes/{id}/leave", { params: { path: { id: classId } } }),
  );
  if (!result.ok) return result;
  redirect({ href: routes.classes, locale: await getLocale() });
}

export async function setArchived(classId: string, archived: boolean): Promise<ActionResult> {
  const result = await submit((api) =>
    archived
      ? api.POST("/api/v1/classes/{id}/archive", { params: { path: { id: classId } } })
      : api.POST("/api/v1/classes/{id}/restore", { params: { path: { id: classId } } }),
  );
  if (result.ok) {
    revalidateLocalized(routes.classPage(classId));
    revalidateLocalized(routes.classes);
  }
  return result;
}

export type OutlineLesson = { id: string; title: string; kind: string };

/** The lessons of a course, for the assignment form's lesson picker. */
export async function courseLessons(slug: string): Promise<ActionResult<OutlineLesson[]>> {
  const result = await submit((api) =>
    api.GET("/api/v1/courses/{slug}", { params: { path: { slug } } }),
  );
  if (!result.ok) return result;
  return {
    ok: true,
    data: result.data.modules.flatMap(({ lessons }) =>
      lessons.map(({ id, title, kind }) => ({ id, title, kind })),
    ),
  };
}
