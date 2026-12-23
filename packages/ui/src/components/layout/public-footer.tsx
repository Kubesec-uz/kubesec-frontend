import { AppLink } from "../navigation";
import type { ReactNode } from "react";
import { Logo } from "../logo";
import { NavLabel, type NavLink } from "./public-header";

export type FooterColumn = { title: string; links: NavLink[] };

/** The home page footer, used on all public pages (agreed). 1200px wide. */
export function PublicFooter({
  tagline,
  columns,
  copyright,
  homeHref = "/",
  homeLabel,
}: {
  tagline: ReactNode;
  columns: FooterColumn[];
  copyright: ReactNode;
  homeHref?: string;
  homeLabel: string;
}) {
  return (
    <footer className="border-line border-t">
      <div className="max-w-narrow mx-auto box-content flex flex-wrap justify-between gap-8 px-6 pt-12 pb-8">
        <div className="flex flex-[1_1_280px] flex-col gap-3">
          <AppLink
            href={homeHref}
            aria-label={homeLabel}
            className="text-fg hover:text-fg self-start"
          >
            <Logo size="sm" />
          </AppLink>
          <p className="text-14 text-subtle m-0 max-w-[300px] leading-[1.6]">{tagline}</p>
        </div>
        {columns.map((col) => (
          <nav key={col.title} aria-label={col.title} className="text-14 flex flex-col gap-2.5">
            <span className="text-fg font-semibold">{col.title}</span>
            {col.links.map((link) => (
              <AppLink
                key={link.href + link.label}
                href={link.href}
                className="text-subtle hover:text-fg"
              >
                <NavLabel label={link.label} badge={link.badge} />
              </AppLink>
            ))}
          </nav>
        ))}
      </div>
      <div className="max-w-narrow border-line text-13 text-subtle mx-auto box-content border-t px-6 pt-5 pb-8">
        {copyright}
      </div>
    </footer>
  );
}
