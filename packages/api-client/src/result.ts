import { isApiError } from "./index";

/** What a form can tell the user; every key has a text in the apps' `errors` messages. */
export const errorKeys = [
  "validation",
  "conflict",
  "rateLimited",
  "planRequired",
  "forbidden",
  "notFound",
  "unavailable",
  "internal",
] as const;
export type ErrorKey = (typeof errorKeys)[number];

/** The answer of a Server Action. Errors are values, because thrown ones lose their message. */
export type ActionResult<T = unknown> =
  | { ok: true; data: T }
  | {
      ok: false;
      error: ErrorKey;
      /** The API's explanation (English), for staff screens. */
      detail?: string;
      /** The API's problem code (`email-unverified`…), for screens that tell codes apart. */
      code?: string;
      /** Invalid fields as the API names them. */
      fields?: string[];
    };
export type ActionFailure = Extract<ActionResult, { ok: false }>;

const KEYS: Record<string, ErrorKey> = {
  "bad-request": "validation",
  validation: "validation",
  unprocessable: "validation",
  conflict: "conflict",
  "rate-limited": "rateLimited",
  "plan-required": "planRequired",
  forbidden: "forbidden",
  "account-blocked": "forbidden",
  "invite-only": "forbidden",
  "not-found": "notFound",
  "not-implemented": "unavailable",
  unavailable: "unavailable",
  unreachable: "unavailable",
};

/** A code the table does not know falls back on its HTTP status. */
const STATUSES: Record<number, ErrorKey> = {
  400: "validation",
  402: "planRequired",
  403: "forbidden",
  404: "notFound",
  409: "conflict",
  422: "validation",
  429: "rateLimited",
  501: "unavailable",
  503: "unavailable",
};

/** Turns an API error into a form error. Anything else is a bug and is thrown on. */
export function actionFailure(error: unknown): ActionFailure {
  if (!isApiError(error)) throw error;
  return {
    ok: false,
    error: KEYS[error.code] ?? STATUSES[error.status] ?? "internal",
    code: error.code,
    detail: error.problem?.detail ?? undefined,
    fields: error.problem?.errors?.map((field) => field.field),
  };
}
