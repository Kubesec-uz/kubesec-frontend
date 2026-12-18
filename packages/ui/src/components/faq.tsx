import type { ReactNode } from "react";
import { cn } from "../lib/cn";

/**
 * FAQ item: native <details>/<summary> as in the design (keyboard and screen-reader
 * support for free). Card #11151F, 14px radius, 18/22 padding.
 */
export function FaqItem({
  question,
  children,
  className,
}: {
  question: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <details
      className={cn("group border-line bg-card rounded-lg border px-[22px] py-[18px]", className)}
    >
      <summary className="text-16 text-fg cursor-pointer font-medium">{question}</summary>
      {/* The answer fades in each time the item opens (a closed <details> hides it). */}
      <div className="text-15 text-subtle group-open:motion-fade mt-3 leading-[1.6]">
        {children}
      </div>
    </details>
  );
}
