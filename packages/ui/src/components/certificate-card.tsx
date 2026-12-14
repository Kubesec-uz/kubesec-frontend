import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import { Badge } from "./badge";
import { LogoMark } from "./logo";

/**
 * Issued certificate on the blue gradient card. `compact` = profile tab (14px radius,
 * 18px padding, 17px title); default = certificates page (18px radius, 22px padding, 20px title).
 * Actions (PDF / Ulashish) are passed in as links.
 */
export function CertificateCard({
  title,
  meta,
  verifiedLabel,
  actions,
  compact,
  className,
}: {
  title: ReactNode;
  /** "ID: [SERT-ID] · [SANA]" */
  meta: ReactNode;
  /** "Tasdiqlangan" */
  verifiedLabel: ReactNode;
  actions: ReactNode;
  compact?: boolean;
  className?: string;
}) {
  return (
    <article
      className={cn(
        "border-line-accent bg-gradient-certificate flex flex-col border",
        compact ? "gap-2.5 rounded-lg p-[18px]" : "gap-3 rounded-xl p-[22px]",
        className,
      )}
    >
      <div className="flex items-center justify-between">
        <LogoMark size={compact ? "sm" : "xl"} />
        <Badge variant={compact ? "outline" : "soft"} tone="green" size={compact ? "sm" : "md"}>
          {verifiedLabel}
        </Badge>
      </div>
      <h3 className={cn("font-heading text-fg m-0 font-bold", compact ? "text-17" : "text-20")}>
        {title}
      </h3>
      <span className="text-12 text-subtle font-mono">{meta}</span>
      <div className={cn("flex flex-wrap", compact ? "text-13 gap-3" : "gap-2.5")}>{actions}</div>
    </article>
  );
}
