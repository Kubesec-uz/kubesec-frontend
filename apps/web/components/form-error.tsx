import { cn } from "@kubesec/ui";
import type { ActionFailure, ActionResult } from "@kubesec/api-client/result";
import { useTranslations } from "next-intl";
import { problemMessage } from "@/lib/problems";

/** The text of a failed request in the page's language (`problemMessage` decides which). */
export function useProblemText() {
  const t = useTranslations("errors");
  const tl = useTranslations("lab");
  return (failure: Pick<ActionFailure, "error" | "code" | "detail">): string => {
    const message = problemMessage(failure);
    if ("errors" in message) return t(message.errors);
    if ("lab" in message) return tl(message.lab);
    return message.detail;
  };
}

/** Why a Server Action did not work, next to its form. */
export function FormError({
  result,
  className,
}: {
  result: ActionResult | null | undefined;
  className?: string;
}) {
  const problemText = useProblemText();
  if (!result || result.ok) return null;
  return (
    <p role="alert" className={cn("text-14 text-warning m-0 leading-[1.5]", className)}>
      {problemText(result)}
    </p>
  );
}
