"use server";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { redirect } from "next/navigation";
import { change } from "@/lib/api";
import { routes } from "@/lib/navigation";

const user = (id: string) => ({ params: { path: { id } } });

/** Creates the account in Keycloak, mails the invitation and opens the new account's page. */
export async function createUser(body: Schemas["CreateUser"]): Promise<ActionResult> {
  const result = await change((api) => api.POST("/api/v1/admin/users", { body }));
  if (!result.ok) return result;
  redirect(`${routes.user(result.data.id)}?invite=${result.data.inviteSent ? "sent" : "failed"}`);
}

export async function setRoles(id: string, roles: Schemas["Role"][]): Promise<ActionResult> {
  return change((api) =>
    api.PUT("/api/v1/admin/users/{id}/roles", { ...user(id), body: { roles } }),
  );
}

export async function blockUser(id: string, reason: string): Promise<ActionResult> {
  return change((api) =>
    api.POST("/api/v1/admin/users/{id}/block", { ...user(id), body: { reason } }),
  );
}

export async function unblockUser(id: string): Promise<ActionResult> {
  return change((api) => api.POST("/api/v1/admin/users/{id}/unblock", user(id)));
}

export async function sendInvite(id: string): Promise<ActionResult> {
  return change((api) => api.POST("/api/v1/admin/users/{id}/invite", user(id)));
}

export async function sendPasswordReset(id: string): Promise<ActionResult> {
  return change((api) => api.POST("/api/v1/admin/users/{id}/reset-password", user(id)));
}

export async function endSessions(id: string): Promise<ActionResult> {
  return change((api) => api.DELETE("/api/v1/admin/users/{id}/sessions", user(id)));
}

/**
 * Takes a teacher's public page down, or lets it show again, whatever the teacher chose
 * (`POST /admin/teachers/{userId}/hide`, backend D-259; audited as `teacher.profile_hide`).
 */
export async function hideTeacherPage(
  id: string,
  hidden: boolean,
): Promise<ActionResult<Schemas["TeacherPageHidden"]>> {
  return change((api) =>
    api.POST("/api/v1/admin/teachers/{user_id}/hide", {
      params: { path: { user_id: id } },
      body: { hidden },
    }),
  );
}

/** Counts one lesson as completed, e.g. a lab that was checked by hand. */
export async function completeLesson(
  id: string,
  lessonId: string,
  reason: string,
): Promise<ActionResult> {
  return change((api) =>
    api.POST("/api/v1/admin/users/{id}/lessons/{lesson_id}/complete", {
      params: { path: { id, lesson_id: lessonId } },
      body: { reason },
    }),
  );
}
