import type { Schemas } from "@kubesec/api-client";
import type { CourseLevel } from "@kubesec/ui";

/** Tag fill colours from the design. */
export const tagColor: Record<Schemas["CourseTag"], string> = {
  practical: "var(--color-accent)",
  new: "var(--color-green-light)",
  "cert-prep": "var(--color-warning)",
  "career-track": "var(--color-green-light)",
  "learning-path": "var(--color-accent-hover)",
};

/** The tag shown on a learning path's card. */
export const pathTag: Record<Schemas["PathKind"], Schemas["CourseTag"]> = {
  career: "career-track",
  path: "learning-path",
  cert: "cert-prep",
};

export const coverBackground = (cover: Schemas["Cover"]) => `var(--gradient-cover-${cover})`;

/** The API's level (1–3) as the design's type. */
export function courseLevel(level: number): CourseLevel {
  return level <= 1 ? 1 : level === 2 ? 2 : 3;
}
