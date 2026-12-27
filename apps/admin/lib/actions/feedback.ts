"use server";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { redirect } from "next/navigation";
import { change } from "@/lib/api";
import { routes } from "@/lib/navigation";

/** Marks a message as done, or opens it again. */
export async function setFeedbackStatus(
  id: string,
  status: Schemas["FeedbackStatus"],
): Promise<ActionResult> {
  return change((api) =>
    api.PATCH("/api/v1/admin/feedback/{id}", { params: { path: { id } }, body: { status } }),
  );
}

/** Deletes a message with its screenshot, and goes back to the list: its page is gone. */
export async function deleteFeedback(id: string): Promise<ActionResult> {
  const deleted = await change((api) =>
    api.DELETE("/api/v1/admin/feedback/{id}", { params: { path: { id } } }),
  );
  // Gone already (another administrator was faster) is what was wanted too.
  if (deleted.ok || deleted.code === "not-found") redirect(routes.feedback);
  return deleted;
}
