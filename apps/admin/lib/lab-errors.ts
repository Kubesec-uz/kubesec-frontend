import type { Schemas } from "@kubesec/api-client";

type AdminLabCode = Extract<
  Schemas["LabProblemCode"],
  | "lab-template-exists"
  | "lab-template-transition"
  | "lab-active-exists"
  | "lab-queue-full"
  | "lab-paused"
>;

/**
 * The text of each lab refusal an administrator can meet (backend D-165), under `errors`: saving
 * a template, moving a version, starting a test run (which skips the daily minutes, so never
 * `lab-daily-limit`). Another code falls back on its status.
 */
const CODE_TEXTS = {
  "lab-template-exists": "codes.labTemplateExists",
  "lab-template-transition": "codes.labTemplateTransition",
  "lab-active-exists": "codes.labActiveExists",
  "lab-queue-full": "codes.labQueueFull",
  "lab-paused": "codes.labPaused",
} as const satisfies Record<AdminLabCode, `codes.${string}`>;

const isAdminLabCode = (code: string): code is AdminLabCode => Object.hasOwn(CODE_TEXTS, code);

/** The text of a refusal's code, or `null` when its status decides. */
export const codeText = (code: string | undefined) =>
  code && isAdminLabCode(code) ? CODE_TEXTS[code] : null;
