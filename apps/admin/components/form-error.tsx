import type { ActionResult } from "@kubesec/api-client/result";
import { cn } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { codeText } from "@/lib/lab-errors";
import { pageCodeText } from "@/lib/page-errors";

/**
 * Why a Server Action did not work (D-19.24): a lab or page code's own text from the catalogue
 * (`lab-paused`, `no-draft`), else the text of its kind (`validation`, `conflict` …, by code or status). Staff
 * also see the API's own explanation under it, which the API writes in the page's language
 * (Accept-Language, lib/api.ts); a code the catalogue does not know still says what happened.
 */
export function FormError({
  result,
  className,
}: {
  result: ActionResult | null | undefined;
  className?: string;
}) {
  const t = useTranslations("errors");
  if (!result || result.ok) return null;
  const fields = result.fields?.length ? `${result.fields.join(", ")}: ` : "";
  return (
    <div role="alert" className={cn("text-14 text-warning flex flex-col gap-1", className)}>
      <span>{t(codeText(result.code) ?? pageCodeText(result.code) ?? result.error)}</span>
      {result.detail ? (
        <span className="text-13 text-subtle font-mono wrap-anywhere">
          {fields + result.detail}
        </span>
      ) : null}
    </div>
  );
}
