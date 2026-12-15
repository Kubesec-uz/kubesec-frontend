import { Card, cn } from "@kubesec/ui";
import type { ReactNode } from "react";

/**
 * Admin section card: 20/22 padding, 18px radius, 18px Space Grotesk heading, 14px gap.
 * Flex sizes in the design are content-box (`box-content` here), so pass `basis-*` with it.
 */
export function Panel({
  id,
  title,
  action,
  className,
  children,
}: {
  id: string;
  title: ReactNode;
  /** A control for the whole section, in front of its heading. */
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const heading = (
    <h2 id={id} className="font-heading text-18 text-fg m-0 font-bold">
      {title}
    </h2>
  );
  return (
    <Card radius="xl" asChild className={cn("flex flex-col gap-3.5 px-[22px] py-5", className)}>
      <section aria-labelledby={id}>
        {action ? (
          <div className="flex items-center gap-2">
            {action}
            {heading}
          </div>
        ) : (
          heading
        )}
        {children}
      </section>
    </Card>
  );
}

/** Label on the left, status or control on the right, a rule above (15px, 12px padding). */
export function PanelRow({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "border-line text-15 text-body flex items-center justify-between gap-3 border-t py-3",
        className,
      )}
    >
      {children}
    </div>
  );
}
