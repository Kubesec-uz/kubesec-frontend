import "server-only";
import type { ApiClient, ApiResult, Body, Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { createApi } from "@kubesec/auth/api";
import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import { cache } from "react";
import { getAccessToken } from "@/auth";
import { FORBIDDEN } from "@/lib/admin";
import { routes } from "@/lib/navigation";
import { templateParam, uuidParam } from "@/lib/params";

export const { api, load, loadOptional, submit } = createApi({
  getAccessToken,
  // Problem texts come back in the page's language (D-19.1).
  getLocale: () => getLocale(),
  signInHref: routes.signIn,
  blockedHref: `${routes.signIn}?error=blocked`,
  forbiddenHref: FORBIDDEN,
});

/** A change by a Server Action: afterwards every page shows the new state. */
export async function change<R extends ApiResult>(
  request: (api: ApiClient) => Promise<R>,
): Promise<ActionResult<Body<R>>> {
  const result = await submit(request);
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

/** One course with its modules; asked for once per page, also when the title needs it too. */
export const loadCourse = cache((raw: string) => {
  const id = uuidParam(raw);
  return load((client) => client.GET("/api/v1/admin/courses/{id}", { params: { path: { id } } }));
});

export const loadExam = cache((raw: string) => {
  const id = uuidParam(raw);
  return load((client) => client.GET("/api/v1/admin/exams/{id}", { params: { path: { id } } }));
});

/** Every course, for a select; the list is paged, so this asks until the last page. */
export async function loadAllCourses(): Promise<Schemas["AdminCourse"][]> {
  const courses: Schemas["AdminCourse"][] = [];
  let cursor: string | null | undefined;
  do {
    const query = { limit: 100, cursor: cursor ?? undefined };
    const page = await load((client) => client.GET("/api/v1/admin/courses", { params: { query } }));
    courses.push(...page.items);
    cursor = page.nextCursor;
  } while (cursor);
  return courses;
}

/** A lab template version (the newest when `version` is absent), for the editor and its title. */
export const loadLabTemplate = cache((raw: string, version?: number) => {
  const id = templateParam(raw);
  return load((client) =>
    client.GET("/api/v1/admin/labs/templates/{id}", {
      params: { path: { id }, query: version ? { version } : {} },
    }),
  );
});
