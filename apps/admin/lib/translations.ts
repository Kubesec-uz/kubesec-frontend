import "server-only";
import type { ApiClient } from "@kubesec/api-client";
import { loadOptional } from "@/lib/api";

/** A translation's state (backend, step 19): learners only get `reviewed` texts. */
export type TranslationCounts = { missing: number; draft: number; reviewed: number };

/** `GET /api/v1/admin/translations/summary` (step 19 contract, "Counters"). */
export type TranslationSummary = {
  items: {
    /** `course`, `module`, `lesson`, `labTemplate` …; a kind the page does not know shows as is. */
    kind: string;
    total: number;
    locales: Partial<Record<"ru" | "en", TranslationCounts>>;
  }[];
};

type SummaryAnswer = { data?: TranslationSummary; error?: unknown; response: Response };

/**
 * The content counters, or `null` when the API has none (an API without the endpoint answers
 * 404). The generated client does not know the path until the lead regenerates it from the
 * backend's OpenAPI document; until then the call goes through an untyped view of `GET`.
 * Afterwards: `loadOptional((api) => api.GET("/api/v1/admin/translations/summary"))`.
 */
export function loadTranslationSummary(): Promise<TranslationSummary | null> {
  return loadOptional((api: ApiClient) => {
    const get = api.GET as unknown as (path: string) => Promise<SummaryAnswer>;
    return get("/api/v1/admin/translations/summary");
  });
}
