"use server";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { submit } from "@/lib/api";
import { isUuid } from "@/lib/params";
import { revalidateLocalized } from "@/lib/revalidate";
import { routes } from "@/lib/routes";

/**
 * A teacher's own visual lessons (step 21, D-19.85): the actions the shared editor
 * (`@kubesec/visual-editor`) asks for, over `/api/v1/teach/visual-lessons` only. There is no
 * publishing, returning or importing here: the API has no such route for a teacher, and an
 * administrator publishes after a review. Someone else's visual lesson is the API's 404.
 */

type Data = Schemas["VisualData"];
type Detail = Schemas["VisualDetail"];
type Revision = Schemas["VisualRevision"];

const refused: ActionResult<never> = { ok: false, error: "validation" };

/** The pages that list the teacher's visual lessons and show their state. */
function changed<R extends ActionResult<unknown>>(result: R, id?: string): R {
  if (result.ok) {
    revalidateLocalized(routes.teach);
    revalidateLocalized(routes.teachContent);
    if (id) revalidateLocalized(routes.teachVisual(id));
  }
  return result;
}

/** A visual lesson of the caller with this slug; it has no draft until the first save. */
export async function createTeacherVisual(slug: string): Promise<ActionResult<Detail>> {
  return changed(
    await submit((api) => api.POST("/api/v1/teach/visual-lessons", { body: { slug } })),
  );
}

/**
 * Saves the document as the working copy. `baseUpdatedAt` is the `updatedAt` of the working copy
 * the editor has (`null` when it has none): the API refuses with `stale-draft` when it was saved
 * in between, and with `submitted` while the copy waits for review.
 */
export async function saveTeacherVisual(
  id: string,
  data: Data,
  baseUpdatedAt: string | null,
): Promise<ActionResult<Revision>> {
  if (!isUuid(id)) return refused;
  return changed(
    await submit((api) =>
      api.PUT("/api/v1/teach/visual-lessons/{id}/draft", {
        params: { path: { id } },
        body: { data, baseUpdatedAt },
      }),
    ),
    id,
  );
}

/** What the API thinks of a document, with a text for every problem. Nothing is saved. */
export async function validateTeacherVisual(
  data: Data,
): Promise<ActionResult<Schemas["VisualValidation"]>> {
  return submit((api) =>
    api.POST("/api/v1/teach/visual-lessons/validate", {
      // The API takes any object here (a broken document is what it is asked about).
      body: { data: data as unknown as Record<string, never> },
    }),
  );
}

/** The visual lesson as it is now, e.g. after a save from another tab. */
export async function reloadTeacherVisual(id: string): Promise<ActionResult<Detail>> {
  if (!isUuid(id)) return refused;
  return submit((api) =>
    api.GET("/api/v1/teach/visual-lessons/{id}", { params: { path: { id } } }),
  );
}

export async function discardTeacherVisual(id: string): Promise<ActionResult> {
  if (!isUuid(id)) return refused;
  return changed(
    await submit((api) =>
      api.DELETE("/api/v1/teach/visual-lessons/{id}/draft", { params: { path: { id } } }),
    ),
    id,
  );
}

/** Sends the working copy to review; an administrator publishes it or returns it with a note. */
export async function submitTeacherVisual(id: string): Promise<ActionResult<Revision>> {
  if (!isUuid(id)) return refused;
  return changed(
    await submit((api) =>
      api.POST("/api/v1/teach/visual-lessons/{id}/submit", {
        params: { path: { id } },
        body: {},
      }),
    ),
    id,
  );
}

/** Copies an earlier revision into the working copy. Nothing changes for readers. */
export async function restoreTeacherVisual(
  id: string,
  revision: string,
): Promise<ActionResult<Revision>> {
  if (!isUuid(id) || !isUuid(revision)) return refused;
  return changed(
    await submit((api) =>
      api.POST("/api/v1/teach/visual-lessons/{id}/revisions/{revision}/restore", {
        params: { path: { id, revision } },
      }),
    ),
    id,
  );
}

/** The saved document as a file: the working copy, else what is published. */
export async function exportTeacherVisual(
  id: string,
  format: Schemas["VisualFormat"],
): Promise<ActionResult<Schemas["VisualExport"]>> {
  if (!isUuid(id)) return refused;
  return submit((api) =>
    api.GET("/api/v1/teach/visual-lessons/{id}/export", {
      params: { path: { id }, query: { format } },
    }),
  );
}
