import { Fragment, type ReactNode } from "react";
import { cn } from "../lib/cn";

export type Crumb = { label: ReactNode; href?: string };

/**
 * "Kurslar › Pod Security Standards" (chevron) or "Darsliklar / Kubernetes asoslari / Pod nima?"
 * (slash). The last crumb is the current page. `renderLink` lets the app use Next.js <Link>.
 */
export function Breadcrumb({
  items,
  separator = "chevron",
  renderLink,
  label,
  className,
  currentClassName = "text-body-alt",
}: {
  items: Crumb[];
  separator?: "chevron" | "slash";
  renderLink?: (href: string, children: ReactNode) => ReactNode;
  /** Accessible name, e.g. "Sahifa yo'li". */
  label: string;
  className?: string;
  /** Colour of the current (last) crumb; the article page shows its tag in accent. */
  currentClassName?: string;
}) {
  return (
    <nav
      aria-label={label}
      className={cn(
        separator === "chevron" ? "text-13 text-muted" : "text-14 text-subtle",
        className,
      )}
    >
      <ol
        className={cn(
          "m-0 flex list-none flex-wrap items-center p-0",
          separator === "chevron" ? "gap-x-[0.3em]" : "gap-x-2",
        )}
      >
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <Fragment key={i}>
              <li>
                {last ? (
                  <span aria-current="page" className={currentClassName}>
                    {item.label}
                  </span>
                ) : item.href ? (
                  (renderLink?.(item.href, item.label) ?? (
                    <a href={item.href} className="hover:text-fg text-inherit">
                      {item.label}
                    </a>
                  ))
                ) : (
                  item.label
                )}
              </li>
              {!last ? <li aria-hidden="true">{separator === "chevron" ? "›" : "/"}</li> : null}
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
