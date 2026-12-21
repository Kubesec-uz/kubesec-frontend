import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import { Badge } from "./badge";

/**
 * Plan card: name, price, CTA, features with green ticks.
 * `featured` = the Pro card (blue border, #0C1631, "Tavsiya etiladi" pill).
 * Pass the CTA (a <Button asChild><Link/></Button>) as `action`.
 */
export function PricingCard({
  name,
  price,
  features,
  action,
  featured,
  featuredLabel,
  headingLevel = 3,
  className,
}: {
  name: ReactNode;
  price: ReactNode;
  features: ReactNode[];
  action: ReactNode;
  featured?: boolean;
  /** e.g. "Tavsiya etiladi" */
  featuredLabel?: ReactNode;
  /** Heading level of the plan name, to fit the page outline. */
  headingLevel?: 2 | 3;
  className?: string;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <article
      className={cn(
        "rounded-card-large lift flex flex-col gap-[18px] border p-8",
        featured ? "border-accent bg-accent-soft" : "border-line bg-card",
        className,
      )}
    >
      {featured && featuredLabel ? (
        <Badge variant="solid" tone="blue" size="md" className="font-body self-start">
          {featuredLabel}
        </Badge>
      ) : null}
      <Heading className="font-heading text-22 text-fg m-0 font-semibold">{name}</Heading>
      <div className="flex items-baseline gap-1.5">
        <span className="font-heading text-40 text-fg min-w-0 font-bold break-words">{price}</span>
      </div>
      {action}
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
        {features.map((f, i) => (
          <li key={i} className="text-15 text-body flex gap-2.5 leading-[1.5]">
            <span aria-hidden="true" className="text-green">
              ✓
            </span>
            <span>{f}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}
