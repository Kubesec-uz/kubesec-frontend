import "server-only";
import { load } from "@/lib/api";

export type CourseRef = { id: string; slug: string; title: string };

/** The catalog's courses (the first hundred), for names and links of assignment targets. */
export async function catalogCourses(): Promise<CourseRef[]> {
  const page = await load((api) =>
    api.GET("/api/v1/courses", { params: { query: { limit: 100 } } }),
  );
  return page.items.map(({ id, slug, title }) => ({ id, slug, title }));
}
