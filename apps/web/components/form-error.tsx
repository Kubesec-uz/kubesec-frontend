import { cn } from "@kubesec/ui";
import type { ActionResult } from "@kubesec/api-client/result";
import { useTranslations } from "next-intl";

/** Why a Server Action did not work, next to its form. */
export function FormError({
  result,
  className,
}: {
  result: ActionResult | null | undefined;
  className?: string;
}) {
  const t = useTranslations("errors");
  if (!result || result.ok) return null;
  return (
    <p role="alert" className={cn("text-14 text-warning m-0 leading-[1.5]", className)}>
      {t(result.error)}
    </p>
  );
}
