import { AppLink } from "../navigation";
import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import { LogoMark, type LogoSize } from "../logo";

/**
 * Slim top bar of the focused screens (lesson player, lab, exam): bottom border,
 * 12px/24px padding, content on the left and actions on the right.
 */
export function FocusHeader({
  start,
  end,
  className,
}: {
  start: ReactNode;
  end?: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "border-line flex flex-wrap items-center justify-between gap-3 border-b px-6 py-3",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-3.5">{start}</div>
      {end ? <div className="flex flex-wrap items-center gap-3">{end}</div> : null}
    </header>
  );
}

/** Logo link, 1px divider and a Space Grotesk title — lesson and exam bars. */
export function FocusTitle({
  href,
  linkLabel,
  title,
  logoSize = "xs",
}: {
  href: string;
  linkLabel: string;
  title: ReactNode;
  logoSize?: LogoSize;
}) {
  return (
    <>
      <AppLink href={href} aria-label={linkLabel} className="flex shrink-0">
        <LogoMark size={logoSize} />
      </AppLink>
      <span aria-hidden="true" className="bg-line-strong h-6 w-px shrink-0" />
      <h1 className="font-heading text-18 text-fg m-0 min-w-0 font-bold">{title}</h1>
    </>
  );
}
