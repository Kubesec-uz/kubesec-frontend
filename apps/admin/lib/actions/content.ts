"use server";

import { isApiError, unwrap, type Schemas } from "@kubesec/api-client";
import { actionFailure, type ActionFailure, type ActionResult } from "@kubesec/api-client/result";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { api, change, submit } from "@/lib/api";
import { CONTENT_KINDS, type ContentKind, type Revision } from "@/lib/content";
import { routes } from "@/lib/navigation";
import { isUuid } from "@/lib/params";

const refused: ActionResult<never> = { ok: false, error: "validation" };

/** The text's place in the API's paths; `null` for an address the API would not parse. */
function place(kind: ContentKind, id: string, locale: string) {
  return CONTENT_KINDS.includes(kind) && isUuid(id) && isLocale(locale)
    ? { kind, id, locale }
    : null;
}

/**
 * Saves the form as the working copy of a lesson or docs page in one language. `baseUpdatedAt`
 * in the draft is the copy the form started from: when someone saved since, the API answers 409
 * `stale-draft` and nothing is written.
 */
export async function saveContentDraft(
  kind: ContentKind,
  id: string,
  locale: string,
  draft: Schemas["ContentDraft"],
): Promise<ActionResult<Revision>> {
  const path = place(kind, id, locale);
  if (!path) return refused;
  return change((client) =>
    client.PUT("/api/v1/admin/content/{kind}/{id}/{locale}/draft", {
      params: { path },
      body: draft,
    }),
  );
}

export type StaleCopy = { working: Revision | null; by: string | null };

/**
 * The working copy as it is now, and who saved it: what the editor shows after `stale-draft`, so
 * the author can take that text or put theirs over it.
 */
export async function loadWorkingCopy(
  kind: ContentKind,
  id: string,
  locale: string,
): Promise<ActionResult<StaleCopy>> {
  const path = place(kind, id, locale);
  if (!path) return refused;
  const detail = await submit((client) =>
    client.GET("/api/v1/admin/content/{kind}/{id}/{locale}", { params: { path } }),
  );
  if (!detail.ok) return detail;
  const working = detail.data.working ?? null;
  const author = working?.updatedBy ?? working?.createdBy;
  const user = author
    ? await submit((client) =>
        client.GET("/api/v1/admin/users/{id}", { params: { path: { id: author } } }),
      )
    : null;
  return { ok: true, data: { working, by: user?.ok ? user.data.displayName : null } };
}

/** Throws the working copy away; the published text stays as it is. */
export async function discardContentDraft(
  kind: ContentKind,
  id: string,
  locale: string,
): Promise<ActionResult> {
  const path = place(kind, id, locale);
  if (!path) return refused;
  return change((client) =>
    client.DELETE("/api/v1/admin/content/{kind}/{id}/{locale}/draft", { params: { path } }),
  );
}

/**
 * Sends the working copy on: `submit` for review, `publish` for readers. With `draft`, the form
 * is saved first, so what moves on is what is on screen.
 */
export async function moveContent(
  step: "submit" | "publish",
  kind: ContentKind,
  id: string,
  locale: string,
  draft: Schemas["ContentDraft"] | null,
): Promise<ActionResult<Revision>> {
  const path = place(kind, id, locale);
  if (!path) return refused;
  if (draft) {
    const saved = await saveContentDraft(kind, id, locale, draft);
    if (!saved.ok) return saved;
  }
  return change((client) =>
    step === "submit"
      ? client.POST("/api/v1/admin/content/{kind}/{id}/{locale}/submit", { params: { path } })
      : client.POST("/api/v1/admin/content/{kind}/{id}/{locale}/publish", { params: { path } }),
  );
}

/** Gives a submitted text back to its author with a note; it is a draft again. */
export async function returnContent(
  kind: ContentKind,
  id: string,
  locale: string,
  note: string,
): Promise<ActionResult<Revision>> {
  const path = place(kind, id, locale);
  if (!path || note.trim() === "") return refused;
  return change((client) =>
    client.POST("/api/v1/admin/content/{kind}/{id}/{locale}/return", {
      params: { path },
      body: { note: note.trim() },
    }),
  );
}

/** Copies an earlier revision into the working copy. Publishing it is a separate step. */
export async function restoreContentRevision(
  kind: ContentKind,
  id: string,
  locale: string,
  rev: string,
): Promise<ActionResult<Revision>> {
  const path = place(kind, id, locale);
  if (!path || !isUuid(rev)) return refused;
  return change((client) =>
    client.POST("/api/v1/admin/content/{kind}/{id}/{locale}/revisions/{rev}/restore", {
      params: { path: { ...path, rev } },
    }),
  );
}

/** A refused import: the form error, and the API's own lines ("Line 6: …") in the page's language. */
export type ImportFailure = ActionFailure & { lines: string[] };

/**
 * Reads a Markdown file with front matter into the working copy (a draft; nothing is published).
 * What the parser refused comes back line by line, as the API words it.
 */
export async function importContent(
  kind: ContentKind,
  id: string,
  locale: string,
  source: string,
): Promise<{ ok: true; data: Revision } | ImportFailure> {
  const path = place(kind, id, locale);
  if (!path) return { ok: false, error: "validation", lines: [] };
  try {
    const data = await unwrap(
      (await api()).POST("/api/v1/admin/content/{kind}/{id}/{locale}/import", {
        params: { path },
        body: { source },
      }),
    );
    revalidatePath("/", "layout");
    return { ok: true, data };
  } catch (error) {
    if (isApiError(error, 401)) redirect(routes.signIn);
    const lines = isApiError(error)
      ? (error.problem?.errors ?? []).map((field) => field.message).filter(Boolean)
      : [];
    return { ...actionFailure(error), lines };
  }
}

/**
 * A lesson's metadata that is the same in every language, and (with `outline`) its module and
 * place in it, which the course's order keeps.
 */
export async function saveLessonMeta(
  id: string,
  patch: Schemas["LessonMetaPatch"],
  outline: { course: string; modules: Schemas["ModuleOrder"][] } | null,
): Promise<ActionResult> {
  if (!isUuid(id) || (outline && !isUuid(outline.course))) return refused;
  const saved = await change((client) =>
    client.PATCH("/api/v1/admin/content/lessons/{id}/meta", {
      params: { path: { id } },
      body: patch,
    }),
  );
  if (!saved.ok || !outline) return saved;
  return change((client) =>
    client.PUT("/api/v1/admin/courses/{id}/outline", {
      params: { path: { id: outline.course } },
      body: { modules: outline.modules },
    }),
  );
}

// ---- Docs tree --------------------------------------------------------------------------------

/** Adds a section or a page at the end of a section (or of the top level). A page opens at once. */
export async function createDocNode(
  kind: Schemas["DocNodeKind"],
  parentId: string | null,
): Promise<ActionResult<{ id: string }>> {
  if (parentId !== null && !isUuid(parentId)) return refused;
  const created = await change((client) =>
    client.POST("/api/v1/admin/content/docs/nodes", { body: { kind, parentId } }),
  );
  if (!created.ok) return created;
  if (kind === "page") redirect(routes.docsPage(created.data.id, "uz"));
  return created;
}

/**
 * Moves a node. `position` is its place among the nodes of the section (from 0). `parentId` is
 * sent only when the node changes its section: `null` there is the top level, while an absent
 * field leaves the node where it is (the API tells the two apart).
 */
export async function moveDocNode(
  id: string,
  position: number,
  parent?: { id: string | null },
): Promise<ActionResult> {
  if (!isUuid(id) || (parent?.id != null && !isUuid(parent.id))) return refused;
  const body = parent ? { parentId: parent.id, position } : { position };
  return change((client) =>
    client.PATCH("/api/v1/admin/content/docs/nodes/{id}", { params: { path: { id } }, body }),
  );
}

/** A section's title and slug in one language. */
export async function nameDocSection(
  id: string,
  locale: string,
  name: Schemas["SectionName"],
): Promise<ActionResult> {
  if (!isUuid(id) || !isLocale(locale)) return refused;
  return change((client) =>
    client.PUT("/api/v1/admin/content/docs/nodes/{id}/names/{locale}", {
      params: { path: { id, locale } },
      body: { title: name.title.trim(), slug: name.slug.trim() },
    }),
  );
}

export async function deleteDocNode(id: string): Promise<ActionResult> {
  if (!isUuid(id)) return refused;
  return change((client) =>
    client.DELETE("/api/v1/admin/content/docs/nodes/{id}", { params: { path: { id } } }),
  );
}

// ---- Course teachers --------------------------------------------------------------------------

/** The teachers who may write the lessons of a course. */
export async function setCourseTeachers(
  course: string,
  userIds: string[],
): Promise<ActionResult<Schemas["CourseTeachersBody"]>> {
  if (!isUuid(course) || !userIds.every(isUuid)) return refused;
  return change((client) =>
    client.PUT("/api/v1/admin/courses/{id}/teachers", {
      params: { path: { id: course } },
      body: { userIds },
    }),
  );
}
