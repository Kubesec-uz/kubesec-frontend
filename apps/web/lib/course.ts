import "server-only";
import type { Schemas } from "@kubesec/api-client";
import { getLocale } from "next-intl/server";
import { cache } from "react";
import { redirect } from "@/i18n/navigation";
import { load } from "@/lib/api";
import { slugParam } from "@/lib/params";
import { routes } from "@/lib/routes";

/** The learner's course with their progress; without an enrolment the public course page opens. */
export const getLearnCourse = cache(async (raw: string) => {
  const slug = slugParam(raw);
  const locale = await getLocale();
  return load(
    (api) => api.GET("/api/v1/me/learning/courses/{slug}", { params: { path: { slug } } }),
    () => redirect({ href: `${routes.courses}/${slug}`, locale }),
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
