import "server-only";
import type { Reference } from "@kubesec/content-editor";
import { getTranslations } from "next-intl/server";
import { loadOptional } from "@/lib/api";

/**
 * The visual lessons a `visual` block can show, for its picker: title, slug and state, so an
 * author sees whether readers can have it yet. `undefined` when the list cannot be loaded: the
 * block then takes the id as text and the server says whether it exists.
 */
export async function loadVisualReferences(): Promise<Reference[] | undefined> {
  const [visuals, t] = await Promise.all([
    loadOptional((api) => api.GET("/api/v1/admin/visual-lessons")),
    getTranslations("visuals.editor.state"),
  ]);
  return visuals?.map((visual) => {
    const state = visual.publishedNumber ? "published" : (visual.working ?? "missing");
    return {
      id: visual.id,
      title: `${visual.title || visual.slug} (${visual.slug} · ${t(state)})`,
    };
  });
}
