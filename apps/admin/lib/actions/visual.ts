"use server";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { change, submit } from "@/lib/api";
import { isUuid } from "@/lib/params";

type Data = Schemas["VisualData"];
type Detail = Schemas["VisualDetail"];
type Revision = Schemas["VisualRevision"];

const refused: ActionResult<never> = { ok: false, error: "validation" };

/** A visual lesson with a slug; `data` is its first draft (an imported file has one). */
export async function createVisual(slug: string): Promise<ActionResult<Detail>> {
  return change((api) => api.POST("/api/v1/admin/visual-lessons", { body: { slug } }));
}

/** A YAML or JSON file as an export writes it: a new visual lesson, or a new draft of one. */
export async function importVisual(source: string): Promise<ActionResult<Detail>> {
  return change((api) => api.POST("/api/v1/admin/visual-lessons/import", { body: { source } }));
}

/**
 * Saves the document as the working copy. `baseUpdatedAt` is the `updatedAt` of the working copy
 * the editor has (`null` when it has none): the API refuses the save with `stale-draft` when
 * somebody else saved in between.
 */
export async function saveVisualDraft(
  id: string,
  data: Data,
  baseUpdatedAt: string | null,
): Promise<ActionResult<Revision>> {
  if (!isUuid(id)) return refused;
  return change((api) =>
    api.PUT("/api/v1/admin/visual-lessons/{id}/draft", {
      params: { path: { id } },
      body: { data, baseUpdatedAt },
    }),
  );
}

/** What the API thinks of a document, with a text for every problem. Nothing is saved. */
export async function validateVisual(
  data: Data,
): Promise<ActionResult<Schemas["VisualValidation"]>> {
  return submit((api) =>
    api.POST("/api/v1/admin/visual-lessons/validate", {
      // The API takes any object here (a broken document is what it is asked about).
      body: { data: data as unknown as Record<string, never> },
    }),
  );
}

/** The visual lesson as it is now, e.g. after another person's save. */
export async function reloadVisual(id: string): Promise<ActionResult<Detail>> {
  if (!isUuid(id)) return refused;
  return submit((api) =>
    api.GET("/api/v1/admin/visual-lessons/{id}", { params: { path: { id } } }),
  );
}

export async function discardVisualDraft(id: string): Promise<ActionResult> {
  if (!isUuid(id)) return refused;
  return change((api) =>
    api.DELETE("/api/v1/admin/visual-lessons/{id}/draft", { params: { path: { id } } }),
  );
}

/** Sends the working copy to review. */
export async function submitVisual(id: string): Promise<ActionResult<Revision>> {
  if (!isUuid(id)) return refused;
  return change((api) =>
    api.POST("/api/v1/admin/visual-lessons/{id}/submit", { params: { path: { id } }, body: {} }),
  );
}

/** Sends a working copy in review back to its author, with what to change. */
export async function returnVisual(id: string, note: string): Promise<ActionResult<Revision>> {
  if (!isUuid(id)) return refused;
  return change((api) =>
    api.POST("/api/v1/admin/visual-lessons/{id}/return", {
      params: { path: { id } },
      body: { note },
    }),
  );
}

/** Publishes the working copy: readers get it from their next request. */
export async function publishVisual(id: string): Promise<ActionResult<Revision>> {
  if (!isUuid(id)) return refused;
  return change((api) =>
    api.POST("/api/v1/admin/visual-lessons/{id}/publish", { params: { path: { id } }, body: {} }),
  );
}

/** Copies an earlier revision into the working copy. Publishing it is a separate step. */
export async function restoreVisualRevision(
  id: string,
  revision: string,
): Promise<ActionResult<Revision>> {
  if (!isUuid(id) || !isUuid(revision)) return refused;
  return change((api) =>
    api.POST("/api/v1/admin/visual-lessons/{id}/revisions/{revision}/restore", {
      params: { path: { id, revision } },
    }),
  );
}

/** The saved document as a file: the working copy, else what is published. */
export async function exportVisual(
  id: string,
  format: Schemas["VisualFormat"],
): Promise<ActionResult<Schemas["VisualExport"]>> {
  if (!isUuid(id)) return refused;
  return submit((api) =>
    api.GET("/api/v1/admin/visual-lessons/{id}/export", {
      params: { path: { id }, query: { format } },
    }),
  );
}
