"use server";

import type { ActionResult } from "@kubesec/api-client/result";
import { revalidateLocalized } from "@/lib/revalidate";
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { submit } from "@/lib/api";
import { normalizeTag, THREAD_LIMITS } from "@/lib/community";
import { routes } from "@/lib/routes";

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

/**
 * Adds the signed-in user's comment: on an article or a tutorial, or a reply to a forum thread.
 * `path` is the page that shows it.
 */
export async function addComment(
  target: string,
  path: string,
  _previous: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  const comment = text(form, "comment");
  if (!comment) return { ok: false, error: "validation" };
  const result = await submit((api) =>
    api.POST("/api/v1/comments", { body: { target, text: comment } }),
  );
  if (result.ok) revalidateLocalized(path);
  return result;
}

/** Starts a forum thread and opens it. The tag is stored without `#`, in lower case. */
export async function createThread(
  _previous: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  const title = text(form, "title");
  const tag = normalizeTag(text(form, "tag"));
  const body = text(form, "body");
  const fields = [
    ...(title.length < THREAD_LIMITS.title[0] || title.length > THREAD_LIMITS.title[1]
      ? ["title"]
      : []),
    ...(tag ? [] : ["tag"]),
    ...(body.length > THREAD_LIMITS.body[1] || !body ? ["body"] : []),
  ];
  if (!tag || fields.length > 0) return { ok: false, error: "validation", fields };
  const result = await submit((api) => api.POST("/api/v1/threads", { body: { title, tag, body } }));
  if (!result.ok) return result;
  revalidateLocalized(routes.community);
  redirect({ href: routes.thread(result.data.id), locale: await getLocale() });
}

/** Hides a thread (teachers and administrators, core-api D-115); the forum no longer lists it. */
export async function hideThread(id: string): Promise<ActionResult> {
  const result = await submit((api) =>
    api.POST("/api/v1/admin/threads/{id}/hide", { params: { path: { id } } }),
  );
  if (result.ok) {
    revalidateLocalized(routes.community);
    revalidateLocalized(routes.thread(id));
  }
  return result;
}

/** Hides a comment or a reply (teachers and administrators); `path` is the page that shows it. */
export async function hideComment(id: string, path: string): Promise<ActionResult> {
  const result = await submit((api) =>
    api.POST("/api/v1/admin/comments/{id}/hide", { params: { path: { id } } }),
  );
  if (result.ok) revalidateLocalized(path);
  return result;
}
