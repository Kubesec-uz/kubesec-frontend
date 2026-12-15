import { badgeVariants, cn } from "@kubesec/ui";
import Link from "next/link";

/** The filter pills of AdminUsers.dc.html as links, so a filtered list has its own address. */
export function FilterLinks({
  label,
  items,
}: {
  label: string;
  items: { key: string; label: string; href: string; active: boolean }[];
}) {
  return (
    <nav aria-label={label} className="flex flex-wrap gap-2.5">
      {items.map((item) => (
        <Link
          key={item.key}
          href={item.href}
          aria-current={item.active ? "true" : undefined}
          className={cn(
            badgeVariants({ tone: item.active ? "blue" : "muted" }),
            "touch-target hover:text-fg",
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
