"use server";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { redirect } from "next/navigation";
import { change } from "@/lib/api";
import { routes } from "@/lib/navigation";

type Publication = Pick<Schemas["ArticlePatch"], "status" | "publishedAt">;

/**
 * Saves an article, then changes its status. A new article is always created as a draft, so when
 * publishing is refused its text is not lost: it stays as a draft in the list.
 */
export async function saveArticle(
  id: string | null,
  article: Schemas["ArticleDraft"],
  publication: Publication,
): Promise<ActionResult> {
  if (id) {
    return change((api) =>
      api.PATCH("/api/v1/admin/articles/{id}", {
        params: { path: { id } },
        body: { ...article, ...publication },
      }),
    );
  }
  const created = await change((api) => api.POST("/api/v1/admin/articles", { body: article }));
  if (!created.ok) return created;
  const { id: createdId } = created.data.article;
  if (publication.status !== "draft") {
    const published = await change((api) =>
      api.PATCH("/api/v1/admin/articles/{id}", {
        params: { path: { id: createdId } },
        body: publication,
      }),
    );
    if (!published.ok) return published;
  }
  redirect(routes.article(createdId));
}
