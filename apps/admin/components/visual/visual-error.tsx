import type { ActionResult } from "@kubesec/api-client/result";
import { useTranslations } from "next-intl";
import { FormError } from "@/components/form-error";

/** The refusals of the visual-lesson API that have a text of their own (backend D-252, D-253). */
const CODES = ["slug-taken", "no-draft", "submitted", "not-submitted", "stale-draft"] as const;
type Code = (typeof CODES)[number];
const isCode = (code: string | undefined): code is Code =>
  code !== undefined && (CODES as readonly string[]).includes(code);

/** Why an action on a visual lesson did not work: its own text, else the form's usual one. */
export function VisualError({ result }: { result: ActionResult | null | undefined }) {
  const t = useTranslations("visuals.errors");
  if (!result || result.ok) return null;
  if (!isCode(result.code)) return <FormError result={result} />;
  return (
    <div role="alert" className="text-14 text-warning">
      {t(result.code)}
    </div>
  );
}
