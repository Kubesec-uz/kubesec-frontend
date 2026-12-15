import type { Schemas } from "@kubesec/api-client";

/** The choices of the content forms, in the order they are offered. */
export const PLANS = ["free", "pro", "team"] as const satisfies Schemas["Plan"][];
export const COURSE_TAGS = [
  "practical",
  "new",
  "cert-prep",
  "career-track",
  "learning-path",
] as const satisfies Schemas["CourseTag"][];
export const COVERS = [
  "navy",
  "blue",
  "cyan",
  "green",
  "amber",
  "rust",
] as const satisfies Schemas["Cover"][];
export const CONTENT_STATUSES = [
  "published",
  "draft",
  "review",
] as const satisfies Schemas["ContentStatus"][];
export const LESSON_KINDS = [
  "video",
  "text",
  "lab",
  "quiz",
] as const satisfies Schemas["LessonKind"][];
export const ARTICLE_TAGS = [
  "kubernetes",
  "security",
  "devops",
] as const satisfies Schemas["ArticleTag"][];

/** The choice with this value; the first one when there is none. */
export function pick<T extends string>(options: readonly [T, ...T[]], value: string): T {
  return options.find((option) => option === value) ?? options[0];
}
