"use server";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { redirect } from "next/navigation";
import { change } from "@/lib/api";
import { routes } from "@/lib/navigation";
import type { Outline } from "@/lib/outline";

const byId = (id: string) => ({ params: { path: { id } } });

/** "+ Yangi kurs": a draft with the basic facts; the editor opens for the rest. */
export async function createCourse(body: Schemas["CourseDraft"]): Promise<ActionResult> {
  const result = await change((api) => api.POST("/api/v1/admin/courses", { body }));
  if (!result.ok) return result;
  redirect(routes.course(result.data.id));
}

export async function updateCourse(
  id: string,
  body: Schemas["CoursePatch"],
): Promise<ActionResult> {
  return change((api) => api.PATCH("/api/v1/admin/courses/{id}", { ...byId(id), body }));
}

export async function orderCourse(id: string, modules: Outline): Promise<ActionResult> {
  return change((api) =>
    api.PUT("/api/v1/admin/courses/{id}/outline", { ...byId(id), body: { modules } }),
  );
}

export async function addModule(course: string, title: string): Promise<ActionResult> {
  return change((api) =>
    api.POST("/api/v1/admin/courses/{id}/modules", { ...byId(course), body: { title } }),
  );
}

export async function renameModule(id: string, title: string): Promise<ActionResult> {
  return change((api) => api.PATCH("/api/v1/admin/modules/{id}", { ...byId(id), body: { title } }));
}

export async function deleteModule(id: string): Promise<ActionResult> {
  return change((api) => api.DELETE("/api/v1/admin/modules/{id}", byId(id)));
}

const EMPTY: Record<Schemas["LessonKind"], Schemas["AdminLessonContent"]> = {
  video: { kind: "video" },
  text: { kind: "text", blocks: [] },
  lab: { kind: "lab" },
  quiz: { kind: "quiz", passMark: 60, questions: [] },
  visual: { kind: "visual" },
};

/** Adds an empty lesson of a kind to a module and opens its editor. */
export async function createLesson(
  course: string,
  module: string,
  title: string,
  kind: Schemas["LessonKind"],
): Promise<ActionResult> {
  const result = await change((api) =>
    api.POST("/api/v1/admin/modules/{id}/lessons", {
      ...byId(module),
      body: { title, content: EMPTY[kind] },
    }),
  );
  if (!result.ok) return result;
  redirect(routes.lesson(course, result.data.id));
}

export async function updateLesson(
  id: string,
  body: Schemas["UpdateLesson"],
): Promise<ActionResult> {
  return change((api) => api.PATCH("/api/v1/admin/lessons/{id}", { ...byId(id), body }));
}

export async function deleteLesson(id: string): Promise<ActionResult> {
  return change((api) => api.DELETE("/api/v1/admin/lessons/{id}", byId(id)));
}
