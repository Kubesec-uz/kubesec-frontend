import type { ReactNode } from "react";
import { cn } from "../lib/cn";

/**
 * The note after a form is saved, in a live region that is always there: "Saqlandi" fades in
 * with a ✓ that pops, the success of the FormStates board. While saving it can say so
 * ("Saqlanmoqda…"). Reduced motion: the note simply appears.
 */
export function SaveStatus({
  saved,
  savedLabel,
  saving = false,
  savingLabel,
  className,
}: {
  saved: boolean;
  savedLabel: ReactNode;
  saving?: boolean;
  savingLabel?: ReactNode;
  className?: string;
}) {
  return (
    <span role="status" className={cn("text-14 text-green-light", className)}>
      {saving && savingLabel ? (
        <span className="motion-fade">{savingLabel}</span>
      ) : saved && !saving ? (
        <span className="motion-fade inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="motion-pop inline-block">
            ✓
          </span>
          {savedLabel}
        </span>
      ) : null}
    </span>
  );
}
