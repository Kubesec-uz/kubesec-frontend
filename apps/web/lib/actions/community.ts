"use server";

import type { ActionResult } from "@kubesec/api-client/result";
import { revalidatePath } from "next/cache";
import { submit } from "@/lib/api";

/** Adds the learner's comment to an article or a tutorial; `path` is the page that shows it. */
export async function addComment(
  target: string,
  path: string,
  _previous: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  const text = String(form.get("comment") ?? "").trim();
  if (!text) return { ok: false, error: "validation" };
  const result = await submit((api) => api.POST("/api/v1/comments", { body: { target, text } }));
  if (result.ok) revalidatePath(path);
  return result;
}
