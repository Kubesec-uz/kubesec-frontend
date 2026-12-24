"use server";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { revalidateLocalized } from "@/lib/revalidate";
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getSessionUser } from "@/auth";
import { submit } from "@/lib/api";
import { examResultHref, loginHref, routes } from "@/lib/routes";

/** Enrols the learner (again is fine) and opens the lesson to continue with. */
export async function enroll(courseSlug: string): Promise<ActionResult> {
  const locale = await getLocale();
  if (!(await getSessionUser())) {
    redirect({ href: loginHref(`${routes.courses}/${courseSlug}`), locale });
  }
  const result = await submit((api) => api.POST("/api/v1/enrollments", { body: { courseSlug } }));
  if (result.ok) redirect({ href: `${routes.learn}/${courseSlug}`, locale });
  if (result.error === "planRequired") redirect({ href: routes.pricing, locale });
  return result;
}

/** Saves the player's position. The page stays as it is. */
export async function saveVideoProgress(
  lessonId: string,
  progress: { positionSeconds: number; secondsWatched: number },
): Promise<void> {
  await submit((api) =>
    api.PUT("/api/v1/lessons/{id}/progress", {
      params: { path: { id: lessonId } },
      body: { status: "started", ...progress },
    }),
  );
}

/**
 * Saves the heading a reader of a text lesson is at, to open the lesson there next time. The
 * page stays as it is. A completed lesson stays completed (the API's `completed` is final).
 */
export async function saveReadingAnchor(lessonId: string, anchor: string): Promise<void> {
  if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(anchor)) return;
  await submit((api) =>
    api.PUT("/api/v1/lessons/{id}/progress", {
      params: { path: { id: lessonId } },
      body: { status: "started", anchor },
    }),
  );
}

/**
 * Reports a lesson as completed. Videos and texts count at once; a lab is only stored, and the
 * answer says `verified: false`, until the server has checked it.
 */
export async function completeLesson(
  courseSlug: string,
  lessonId: string,
): Promise<ActionResult<Schemas["LessonProgress"]>> {
  const result = await submit((api) =>
    api.PUT("/api/v1/lessons/{id}/progress", {
      params: { path: { id: lessonId } },
      body: { status: "completed" },
    }),
  );
  if (result.ok) revalidateLocalized(`${routes.learn}/${courseSlug}`, "layout");
  return result;
}

/**
 * The learner's KUBE total. The API credits the points of a completion shortly after it (from its
 * outbox, within about a second), so the lesson screen reads the total before and then again
 * until it grows, and shows what was really earned.
 */
export async function kubeTotal(): Promise<number | null> {
  const result = await submit((api) => api.GET("/api/v1/me/stats"));
  return result.ok ? result.data.kube : null;
}

/** The learner's certificate for a course, once the API has issued it (also shortly after). */
export async function courseCertificate(
  courseSlug: string,
): Promise<Schemas["MyCertificate"] | null> {
  const result = await submit((api) => api.GET("/api/v1/me/certificates"));
  if (!result.ok) return null;
  return result.data.find((certificate) => certificate.courseSlug === courseSlug) ?? null;
}

/** Sends the answers of a quiz; the server grades them. */
export async function submitQuiz(
  courseSlug: string,
  lessonId: string,
  answers: Schemas["QuizAnswer"][],
): Promise<ActionResult<Schemas["QuizResult"]>> {
  const result = await submit((api) =>
    api.POST("/api/v1/lessons/{id}/quiz/attempts", {
      params: { path: { id: lessonId } },
      body: { answers },
    }),
  );
  if (result.ok) revalidateLocalized(`${routes.learn}/${courseSlug}`, "layout");
  return result;
}

export type OpenAttempt = {
  attempt: Schemas["Attempt"];
  /** Left when the server answered: the learner's clock may be wrong. */
  secondsLeft: number;
};

/** Starts the exam, or returns the attempt that is running. */
export async function openExam(examId: string): Promise<ActionResult<OpenAttempt>> {
  const result = await submit((api) =>
    api.POST("/api/v1/exams/{id}/attempts", { params: { path: { id: examId } } }),
  );
  if (!result.ok) return result;
  const left = (Date.parse(result.data.deadlineAt) - Date.now()) / 1000;
  return { ok: true, data: { attempt: result.data, secondsLeft: Math.max(0, Math.floor(left)) } };
}

export async function answerQuestion(
  attemptId: string,
  questionId: string,
  optionId: string,
): Promise<ActionResult> {
  return submit((api) =>
    api.PUT("/api/v1/attempts/{id}/answers/{question_id}", {
      params: { path: { id: attemptId, question_id: questionId } },
      body: { optionId },
    }),
  );
}

/** Ends the attempt and opens its result. */
export async function finishExam(courseSlug: string, attemptId: string): Promise<ActionResult> {
  const result = await submit((api) =>
    api.POST("/api/v1/attempts/{id}/submit", { params: { path: { id: attemptId } } }),
  );
  if (!result.ok) return result;
  redirect({ href: examResultHref(courseSlug, attemptId), locale: await getLocale() });
}
