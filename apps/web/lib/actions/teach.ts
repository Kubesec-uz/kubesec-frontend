"use server";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { isLocale } from "@kubesec/i18n";
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { submit } from "@/lib/api";
import { isUuid } from "@/lib/params";
import { revalidateLocalized } from "@/lib/revalidate";
import { routes } from "@/lib/routes";
import { BIO_MAX, TEACHER_SLUG, type Revision } from "@/lib/teach";

/**
 * What a teacher changes in their area (step 21). core-api checks the role and the course
 * (`/teach`, backend D-242): these actions only pass the forms on and say how it went.
 */

const refused: ActionResult<never> = { ok: false, error: "validation" };
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
const IMAGE_MAX_BYTES = 2 * 1024 * 1024;

/** The text's place in the API's paths; `null` for an address the API would not parse. */
const place = (id: string, locale: string) =>
  isUuid(id) && isLocale(locale) ? { id, locale } : null;

/** The lists that show a text's state: the teacher's home and the list of lesson texts. */
function revalidateTexts(lesson?: string) {
  revalidateLocalized(routes.teach);
  revalidateLocalized(routes.teachContent);
  if (lesson) revalidateLocalized(routes.teachLesson(lesson));
}

/**
 * Saves the form as the working copy of a lesson's text in one language. `baseUpdatedAt` is the
 * copy the form started from: when someone saved since, the API answers 409 `stale-draft`.
 */
export async function saveLessonDraft(
  id: string,
  locale: string,
  draft: Schemas["ContentDraft"],
): Promise<ActionResult<Revision>> {
  const path = place(id, locale);
  if (!path) return refused;
  const saved = await submit((api) =>
    api.PUT("/api/v1/teach/content/lessons/{id}/{locale}/draft", { params: { path }, body: draft }),
  );
  if (saved.ok) revalidateTexts(id);
  return saved;
}

/** The working copy as it is now: what the editor offers after `stale-draft`. */
export async function loadLessonWorkingCopy(
  id: string,
  locale: string,
): Promise<ActionResult<Revision | null>> {
  const path = place(id, locale);
  if (!path) return refused;
  const detail = await submit((api) =>
    api.GET("/api/v1/teach/content/lessons/{id}/{locale}", { params: { path } }),
  );
  return detail.ok ? { ok: true, data: detail.data.working ?? null } : detail;
}

/** Throws the working copy away; the published text stays as it is. */
export async function discardLessonDraft(id: string, locale: string): Promise<ActionResult> {
  const path = place(id, locale);
  if (!path) return refused;
  const gone = await submit((api) =>
    api.DELETE("/api/v1/teach/content/lessons/{id}/{locale}/draft", { params: { path } }),
  );
  if (gone.ok) revalidateTexts(id);
  return gone;
}

/**
 * Hands the working copy to an administrator. With `draft`, the form is saved first, so what is
 * reviewed is what is on screen.
 */
export async function submitLesson(
  id: string,
  locale: string,
  draft: Schemas["ContentDraft"] | null,
): Promise<ActionResult<Revision>> {
  const path = place(id, locale);
  if (!path) return refused;
  if (draft) {
    const saved = await saveLessonDraft(id, locale, draft);
    if (!saved.ok) return saved;
  }
  const sent = await submit((api) =>
    api.POST("/api/v1/teach/content/lessons/{id}/{locale}/submit", { params: { path } }),
  );
  if (sent.ok) revalidateTexts(id);
  return sent;
}

/** Copies an earlier revision the teacher wrote into the working copy (someone else's: 403). */
export async function restoreLessonRevision(
  id: string,
  locale: string,
  rev: string,
): Promise<ActionResult<Revision>> {
  const path = place(id, locale);
  if (!path || !isUuid(rev)) return refused;
  const restored = await submit((api) =>
    api.POST("/api/v1/teach/content/lessons/{id}/{locale}/revisions/{rev}/restore", {
      params: { path: { ...path, rev } },
    }),
  );
  if (restored.ok) revalidateTexts(id);
  return restored;
}

/** The lesson's details that all languages share; refused once its Uzbek text is published. */
export async function saveLessonMeta(
  id: string,
  patch: Schemas["LessonMetaPatch"],
): Promise<ActionResult> {
  if (!isUuid(id)) return refused;
  const saved = await submit((api) =>
    api.PATCH("/api/v1/teach/content/lessons/{id}/meta", { params: { path: { id } }, body: patch }),
  );
  if (saved.ok) revalidateTexts(id);
  return saved;
}

/** Adds a text or a visual lesson at the end of a module and opens its Uzbek text. */
export async function createLesson(
  courseId: string,
  _previous: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  const text = (key: string) => String(form.get(key) ?? "").trim();
  const kind = text("kind");
  const title = text("title");
  const moduleId = text("moduleId");
  const visualId = text("visualId");
  const fields = [
    ...(title === "" || [...title].length > 200 ? ["title"] : []),
    ...(isUuid(moduleId) ? [] : ["moduleId"]),
    ...(kind === "visual" && !isUuid(visualId) ? ["visualId"] : []),
  ];
  if (!isUuid(courseId) || (kind !== "text" && kind !== "visual") || fields.length > 0) {
    return { ok: false, error: "validation", fields };
  }
  const created = await submit((api) =>
    api.POST("/api/v1/teach/content/courses/{course_id}/lessons", {
      params: { path: { course_id: courseId } },
      body: {
        kind,
        moduleId,
        title,
        slug: text("slug") || null,
        visualId: kind === "visual" ? visualId : null,
      },
    }),
  );
  if (!created.ok) return created;
  revalidateTexts();
  redirect({ href: routes.teachLesson(created.data.id), locale: await getLocale() });
}

/**
 * Sends an image to the API (`POST /teach/media`), which stores it and answers its id. The file
 * comes in a form (`file`). The API decides the type from the bytes; the checks here only save
 * the round trip.
 */
export async function uploadTeacherImage(form: FormData): Promise<ActionResult<{ id: string }>> {
  const file = form.get("file");
  if (!(file instanceof File) || !IMAGE_TYPES.includes(file.type)) {
    return { ok: false, error: "validation", code: "unsupported-media-type" };
  }
  if (file.size > IMAGE_MAX_BYTES) {
    return { ok: false, error: "validation", code: "payload-too-large" };
  }
  const bytes = await file.arrayBuffer();
  const answer = await submit((api) =>
    api.POST("/api/v1/teach/media", {
      // The generated type calls a binary body a string; it is sent as it is.
      body: bytes as unknown as string,
      bodySerializer: (body) => body,
      headers: { "content-type": file.type },
    }),
  );
  return answer.ok ? { ok: true, data: { id: answer.data.id } } : answer;
}

/** The teacher's public page: its address, whether it is shown, the photo and the texts. */
export async function saveTeacherProfile(
  profile: Schemas["TeacherProfileForm"],
): Promise<ActionResult<Schemas["OwnTeacherProfile"]>> {
  const slug = profile.slug.trim();
  const bio = profile.bio ?? {};
  const fields = [
    ...(TEACHER_SLUG.test(slug) ? [] : ["slug"]),
    ...(["uz", "ru", "en"] as const)
      .filter((language) => [...(bio[language] ?? "")].length > BIO_MAX)
      .map((language) => `bio.${language}`),
    ...(profile.photoMediaId && !isUuid(profile.photoMediaId) ? ["photoMediaId"] : []),
  ];
  if (fields.length > 0) return { ok: false, error: "validation", fields };
  const saved = await submit((api) =>
    api.PUT("/api/v1/teach/profile", { body: { ...profile, slug } }),
  );
  if (saved.ok) {
    revalidateLocalized(routes.teachProfile);
    revalidateLocalized(routes.teacherPage(slug));
  }
  return saved;
}
