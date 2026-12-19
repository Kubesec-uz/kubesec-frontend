import "server-only";
import { load } from "@/lib/api";

export type CourseRef = { id: string; slug: string; title: string };

/** Every course of the catalog, page by page, for the teacher's assignment form. */
export async function allCatalogCourses(): Promise<CourseRef[]> {
  const courses: CourseRef[] = [];
  let cursor: string | undefined;
  do {
    const page = await load((api) =>
      api.GET("/api/v1/courses", { params: { query: { cursor, limit: 100 } } }),
    );
    courses.push(...page.items.map(({ id, slug, title }) => ({ id, slug, title })));
    cursor = page.nextCursor ?? undefined;
  } while (cursor);
  return courses;
}
