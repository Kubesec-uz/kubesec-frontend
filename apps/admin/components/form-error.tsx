import type { ActionResult } from "@kubesec/api-client/result";
import { cn } from "@kubesec/ui";
import { useTranslations } from "next-intl";

/** Why a Server Action did not work. Staff also see the API's own explanation (English). */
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
      <span>{t(result.error)}</span>
      {result.detail ? (
        <span className="text-13 text-subtle font-mono wrap-anywhere">
          {fields + result.detail}
        </span>
      ) : null}
    </div>
  );
}
