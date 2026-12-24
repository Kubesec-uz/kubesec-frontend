"use server";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { isLocale } from "@/i18n/config";
import { change, submit } from "@/lib/api";
import { IMAGE_MAX_BYTES, IMAGE_TYPES } from "@kubesec/content-editor/blocks";
import { isPageSlug } from "@/lib/page-names";
import { isUuid } from "@/lib/params";

type Revision = Schemas["PageRevision"];

const refused: ActionResult<never> = { ok: false, error: "validation" };

/** The page's place in the API's paths; `null` for an address the API would not parse. */
function place(slug: string, locale: string) {
  return isPageSlug(slug) && isLocale(locale) ? { slug, locale } : null;
}

/** Saves the form as the draft of the page in one language. Readers still get the published text. */
export async function savePageDraft(
  slug: string,
  locale: string,
  content: Schemas["PageContent"],
): Promise<ActionResult<Revision>> {
  const path = place(slug, locale);
  if (!path) return refused;
  return change((api) =>
    api.PUT("/api/v1/admin/pages/{slug}/{locale}/draft", { params: { path }, body: content }),
  );
}

/**
 * Publishes the draft: readers get it from their next request (core-api forgets its cached copy).
 * With `content`, the form is saved as the draft first, so what is published is what is on screen.
 */
export async function publishPage(
  slug: string,
  locale: string,
  content: Schemas["PageContent"] | null,
): Promise<ActionResult<Revision>> {
  const path = place(slug, locale);
  if (!path) return refused;
  if (content) {
    const saved = await savePageDraft(slug, locale, content);
    if (!saved.ok) return saved;
  }
  return change((api) =>
    api.POST("/api/v1/admin/pages/{slug}/{locale}/publish", { params: { path }, body: {} }),
  );
}

/** Throws the draft away; the published text stays as it is. */
export async function discardPageDraft(slug: string, locale: string): Promise<ActionResult> {
  const path = place(slug, locale);
  if (!path) return refused;
  return change((api) =>
    api.DELETE("/api/v1/admin/pages/{slug}/{locale}/draft", { params: { path } }),
  );
}

/** Copies an earlier revision into the draft. Publishing it is a separate step. */
export async function restorePageRevision(
  slug: string,
  locale: string,
  id: string,
): Promise<ActionResult<Revision>> {
  const path = place(slug, locale);
  if (!path || !isUuid(id)) return refused;
  return change((api) =>
    api.POST("/api/v1/admin/pages/{slug}/{locale}/revisions/{id}/restore", {
      params: { path: { ...path, id } },
    }),
  );
}

/**
 * Sends an image to the API, which stores it and answers its id. The file comes in a form
 * (`file`), because a Server Action cannot take a `File` argument on its own in every browser.
 * The API decides the type from the bytes; the checks here only save the round trip.
 */
export async function uploadMedia(form: FormData): Promise<ActionResult<{ id: string }>> {
  const file = form.get("file");
  if (!(file instanceof File) || !IMAGE_TYPES.includes(file.type)) {
    return { ok: false, error: "validation", code: "unsupported-media-type" };
  }
  if (file.size > IMAGE_MAX_BYTES) {
    return { ok: false, error: "validation", code: "payload-too-large" };
  }
  const bytes = await file.arrayBuffer();
  const answer = await submit((api) =>
    api.POST("/api/v1/admin/media", {
      // The generated type calls a binary body a string; it is sent as it is.
      body: bytes as unknown as string,
      bodySerializer: (body) => body,
      headers: { "content-type": file.type },
    }),
  );
  return answer.ok ? { ok: true, data: { id: answer.data.id } } : answer;
}
