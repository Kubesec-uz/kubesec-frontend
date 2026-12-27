import type { ActionFailure } from "@kubesec/api-client/result";
import type uz from "../messages/uz.json";
import { labCodeText, type LabCodeText } from "./lab-errors";

/** A text of the `errors` namespace. */
export type ErrorText = keyof (typeof uz)["errors"];

/**
 * The problem codes every module of the API can send (backend `platform::error`), plus the
 * client's own `unreachable`, each with its text under `errors`. A code here shows this text in
 * the page's language, whatever the API's `detail` says: the texts are reviewed in all three
 * languages, and the details of `bad-request` and `internal` are written for developers.
 */
export const PROBLEM_TEXTS = {
  "bad-request": "validation",
  unauthorized: "unauthorized",
  forbidden: "forbidden",
  "account-blocked": "accountBlocked",
  "invite-only": "inviteOnly",
  "email-unverified": "emailUnverified",
  "not-found": "notFound",
  gone: "gone",
  conflict: "conflict",
  validation: "validation",
  unprocessable: "unprocessable",
  "plan-required": "planRequired",
  "rate-limited": "rateLimited",
  "not-implemented": "notImplemented",
  unavailable: "unavailable",
  internal: "internal",
  unreachable: "unavailable",
} as const satisfies Record<string, ErrorText>;

export type ProblemCode = keyof typeof PROBLEM_TEXTS;

const isProblemCode = (code: string): code is ProblemCode => Object.hasOwn(PROBLEM_TEXTS, code);

/** What a failure says to people, before it is translated. */
export type ProblemMessage =
  | { errors: ErrorText }
  | { lab: LabCodeText }
  /** The API's own `detail`, already in the request's (the page's) language. */
  | { detail: string };

/**
 * The text of a failed request, in this order: a code every module sends has its catalogue text;
 * a lab's own code (`lab-*`) has the labs' catalogue text; any other code shows the API's
 * `detail`, which comes in the page's language (`Accept-Language`); without one, the text of the
 * status (`error`).
 */
export function problemMessage(
  failure: Pick<ActionFailure, "error" | "code" | "detail">,
): ProblemMessage {
  const { code, detail } = failure;
  if (code && isProblemCode(code)) return { errors: PROBLEM_TEXTS[code] };
  const lab = labCodeText(code);
  if (lab) return { lab };
  if (detail?.trim()) return { detail: detail.trim() };
  return { errors: failure.error };
}
