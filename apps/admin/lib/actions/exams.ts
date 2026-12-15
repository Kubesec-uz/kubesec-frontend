"use server";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { redirect } from "next/navigation";
import { change } from "@/lib/api";
import { routes } from "@/lib/navigation";

const byId = (id: string) => ({ params: { path: { id } } });
const question = (id: string, qid: string) => ({ params: { path: { id, qid } } });

export async function createExam(body: Schemas["ExamDraft"]): Promise<ActionResult> {
  const result = await change((api) => api.POST("/api/v1/admin/exams", { body }));
  if (!result.ok) return result;
  redirect(routes.exam(result.data.id));
}

export async function updateExam(id: string, body: Schemas["ExamPatch"]): Promise<ActionResult> {
  return change((api) => api.PATCH("/api/v1/admin/exams/{id}", { ...byId(id), body }));
}

export async function addQuestion(
  id: string,
  body: Schemas["QuestionDraft"],
): Promise<ActionResult> {
  return change((api) => api.POST("/api/v1/admin/exams/{id}/questions", { ...byId(id), body }));
}

export async function updateQuestion(
  id: string,
  qid: string,
  body: Schemas["QuestionDraft"],
): Promise<ActionResult> {
  return change((api) =>
    api.PUT("/api/v1/admin/exams/{id}/questions/{qid}", { ...question(id, qid), body }),
  );
}

export async function deleteQuestion(id: string, qid: string): Promise<ActionResult> {
  return change((api) => api.DELETE("/api/v1/admin/exams/{id}/questions/{qid}", question(id, qid)));
}

export async function orderQuestions(id: string, questionIds: string[]): Promise<ActionResult> {
  return change((api) =>
    api.PUT("/api/v1/admin/exams/{id}/question-order", { ...byId(id), body: { questionIds } }),
  );
}
