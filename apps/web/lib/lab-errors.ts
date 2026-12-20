import type { Schemas } from "@kubesec/api-client";
import type { ActionFailure } from "@kubesec/api-client/result";

/** A code the lab screens tell apart: the labs' refusals and the unconfirmed e-mail. */
export type LabCode = Schemas["LabProblemCode"] | "email-unverified";

/**
 * The text of each refused lab request (backend D-165), under `lab`. The table names every code
 * of the API document: a new code does not compile until it has a text.
 */
export const LAB_CODE_TEXTS = {
  "email-unverified": "errors.codes.emailUnverified",
  "lab-active-exists": "errors.codes.activeExists",
  "lab-daily-limit": "errors.codes.dailyLimit",
  "lab-queue-full": "errors.codes.queueFull",
  "lab-paused": "errors.codes.paused",
  "lab-template-unpublished": "errors.codes.templateUnpublished",
  "lab-lesson-required": "errors.codes.lessonRequired",
  "lab-lesson-mismatch": "errors.codes.lessonMismatch",
  "lab-passed": "errors.codes.passed",
  "lab-no-extensions": "errors.codes.noExtensions",
  "lab-not-usable": "errors.codes.notUsable",
  "lab-no-checks": "errors.codes.noChecks",
  "lab-check-running": "errors.codes.checkRunning",
  "lab-check-rate-limit": "errors.codes.checkRateLimit",
  "lab-terminal-rate-limit": "errors.codes.terminalRateLimit",
  "lab-template-exists": "errors.codes.templateExists",
  "lab-template-transition": "errors.codes.templateTransition",
} as const satisfies Record<LabCode, `errors.codes.${string}`>;

export type LabCodeText = (typeof LAB_CODE_TEXTS)[LabCode];

const isLabCode = (code: string): code is LabCode => Object.hasOwn(LAB_CODE_TEXTS, code);

/** The text of a refusal's code, or `null` for a code the labs do not have (its status decides). */
export const labCodeText = (code: string | undefined): LabCodeText | null =>
  code && isLabCode(code) ? LAB_CODE_TEXTS[code] : null;

/**
 * Why a session's environment could not be made (`errorCode`), under `lab`; the card adds the
 * code itself for support. Every code of the API document has a text.
 */
export const LAB_ERROR_TEXTS = {
  "LAB-RUNTIME": "error.codes.runtime",
  "LAB-PROVISION": "error.codes.provision",
  "LAB-TIMEOUT": "error.codes.timeout",
  "LAB-GONE": "error.codes.gone",
  "LAB-SETUP": "error.codes.setup",
  "LAB-SEED": "error.codes.seed",
  "LAB-TEMPLATE": "error.codes.template",
  "LAB-DRIVER": "error.codes.driver",
  "LAB-STATUS": "error.codes.status",
  "LAB-HANDLE": "error.codes.handle",
  "LAB-STATE": "error.codes.state",
  "LAB-DB": "error.codes.db",
  "LAB-EXEC": "error.codes.exec",
  "LAB-TERMINAL": "error.codes.terminal",
} as const satisfies Record<Schemas["LabErrorCode"], `error.codes.${string}`>;

export type LabErrorText = (typeof LAB_ERROR_TEXTS)[Schemas["LabErrorCode"]];

const isLabErrorCode = (code: string): code is Schemas["LabErrorCode"] =>
  Object.hasOwn(LAB_ERROR_TEXTS, code);

/** The reason of a session's `errorCode`, or `null` for a code this build does not know. */
export const labErrorText = (code: string | null | undefined): LabErrorText | null =>
  code && isLabErrorCode(code) ? LAB_ERROR_TEXTS[code] : null;

/** Each action's text by status, for a code this build does not know; the others say `other`. */
const ACTION_TEXTS = {
  start: {
    conflict: "errors.start.conflict",
    rateLimited: "errors.start.rateLimited",
    unavailable: "errors.start.unavailable",
    planRequired: "errors.start.planRequired",
    notFound: "errors.start.notFound",
    other: "errors.start.other",
  },
  check: {
    conflict: "errors.check.conflict",
    rateLimited: "errors.check.rateLimited",
    validation: "errors.check.validation",
    other: "errors.check.other",
  },
  extend: {
    conflict: "errors.extend.conflict",
    rateLimited: "errors.extend.rateLimited",
    other: "errors.extend.other",
  },
  stop: { other: "errors.stop.other" },
} as const;

export type LabAction = keyof typeof ACTION_TEXTS;
type ActionText = {
  [A in LabAction]: (typeof ACTION_TEXTS)[A][keyof (typeof ACTION_TEXTS)[A]];
}[LabAction];

/** What a failed lab action says, under `lab`: its code's own text, else the action's text. */
export const labActionError = (
  action: LabAction,
  failure: Pick<ActionFailure, "error" | "code">,
): LabCodeText | ActionText => {
  const texts: Partial<Record<string, ActionText>> = ACTION_TEXTS[action];
  return labCodeText(failure.code) ?? texts[failure.error] ?? ACTION_TEXTS[action].other;
};
