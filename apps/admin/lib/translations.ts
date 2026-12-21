import "server-only";
import type { Schemas } from "@kubesec/api-client";
import { loadOptional } from "@/lib/api";

/** A translation's state (backend, step 19): learners only get `reviewed` texts. */
export type TranslationCounts = Schemas["TranslationCounts"];

/** `GET /api/v1/admin/translations/summary`: courses, modules, lessons and lab templates. */
export type TranslationSummary = Schemas["TranslationSummary"];

/** The content counters, or `null` when the API has none (an older API answers 404). */
export function loadTranslationSummary(): Promise<TranslationSummary | null> {
  return loadOptional((api) => api.GET("/api/v1/admin/translations/summary"));
}
