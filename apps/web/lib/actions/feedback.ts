"use server";

import { unwrap } from "@kubesec/api-client";
import { actionFailure, type ActionResult } from "@kubesec/api-client/result";
import { headers } from "next/headers";
import { api } from "@/lib/api";
import { FEEDBACK_TEXT_MAX, screenshotProblem } from "@/lib/feedback";
import { visitorHeaders } from "@/lib/visitor";

/**
 * Sends what the feedback dialog has: `text`, `page` and, if there is one, `screenshot`. Open to
 * visitors who are not signed in. An expired session does not send the person to the sign-in page:
 * what they wrote would be lost.
 */
export async function sendFeedback(form: FormData): Promise<ActionResult<null>> {
  const written = form.get("text");
  const page = form.get("page");
  const file = form.get("screenshot");
  if (typeof written !== "string" || typeof page !== "string") {
    return { ok: false, error: "validation" };
  }
  // A form sends every line break as two characters; the limit is counted as core-api counts it.
  const text = written.replace(/\r\n/g, "\n").trim();
  if (!text || [...text].length > FEEDBACK_TEXT_MAX) {
    return { ok: false, error: "validation", fields: ["text"] };
  }
  const problem = file instanceof File ? screenshotProblem(file) : null;
  if (problem) {
    const code = problem === "tooLarge" ? "payload-too-large" : "unsupported-media-type";
    return { ok: false, error: "validation", code };
  }
  const screenshot =
    file instanceof File
      ? {
          contentType: file.type,
          data: Buffer.from(await file.arrayBuffer()).toString("base64"),
        }
      : undefined;
  try {
    const client = await api();
    await unwrap(
      client.POST("/api/v1/feedback", {
        body: { text, page, screenshot },
        headers: visitorHeaders(await headers()),
      }),
    );
    return { ok: true, data: null };
  } catch (error) {
    return actionFailure(error);
  }
}
