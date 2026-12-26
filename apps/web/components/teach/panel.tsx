import { Card, cn } from "@kubesec/ui";
import type { ReactNode } from "react";

/**
 * A titled box of the teacher's pages: a region named by its heading. `region={false}` when a
 * table inside carries the same name (two landmarks may not share one).
 */
export function Panel({
  id,
  title,
  className,
  region = true,
  children,
}: {
  id: string;
  title: ReactNode;
  className?: string;
  region?: boolean;
  children: ReactNode;
}) {
  return (
    <Card tone="surface" asChild className={cn("flex min-w-0 flex-col gap-3.5 p-5", className)}>
      <section aria-labelledby={region ? `${id}-title` : undefined}>
        <h2 id={`${id}-title`} className="font-heading text-18 text-fg m-0 font-bold">
          {title}
        </h2>
        {children}
      </section>
    </Card>
  );
}
