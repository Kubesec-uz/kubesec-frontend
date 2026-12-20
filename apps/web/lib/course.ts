import "server-only";
import type { Schemas } from "@kubesec/api-client";
import { redirect } from "next/navigation";
import { cache } from "react";
import { load } from "@/lib/api";
import { slugParam } from "@/lib/params";
import { routes } from "@/lib/routes";

/** The learner's course with their progress; without an enrolment the public course page opens. */
export const getLearnCourse = cache((raw: string) => {
  const slug = slugParam(raw);
  return load(
    (api) => api.GET("/api/v1/me/learning/courses/{slug}", { params: { path: { slug } } }),
    () => redirect(`${routes.courses}/${slug}`),
  );
});

/** The lesson to continue with: the first one that is not done. */
export function nextItem({ modules }: Schemas["LearnCourse"]): Schemas["LearnItem"] | undefined {
  const items = modules.flatMap((module) => module.items);
  return (
    items.find((item) => !item.done && !item.pending) ??
    items.find((item) => !item.done) ??
    items[0]
  );
}
