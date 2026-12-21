"use client";

import type { Schemas } from "@kubesec/api-client";
import { cn, SearchInput, useFlip } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useRef, useState } from "react";
import { EmptyResetButton, EmptyResults } from "@/components/empty-results";
import { contentLang } from "@/lib/content-lang";
import { docHref } from "@/lib/routes";

/** Docs.dc.html left column: search, then the tutorial groups. Search filters the list. */
export function DocsSidebar({
  groups: all,
  group,
  slug,
}: {
  groups: Schemas["DocGroup"][];
  /** The open page. */
  group: string;
  slug: string;
}) {
  const t = useTranslations("docs");
  const [query, setQuery] = useState("");
  const needle = query.trim().toLocaleLowerCase("uz");
  const groups = all
    .map((g) => ({
      ...g,
      items: g.items.filter(
        (item) => !needle || item.label.toLocaleLowerCase("uz").includes(needle),
      ),
    }))
    .filter((g) => g.items.length > 0);
  // A search: headings and pages that stay slide up, the others go at once. Headings and pages
  // are flipped one by one (never a group as a whole), so nothing moves twice.
  const results = useRef<HTMLDivElement>(null);
  useFlip(results, [groups.map((g) => g.items.map((item) => item.slug).join()).join(" ")]);

  return (
    <nav
      aria-label={t("root")}
      className="border-line box-content flex max-w-[280px] min-w-0 flex-[1_1_240px] flex-col gap-5 border-r px-5 py-7"
    >
      <SearchInput
        tone="card"
        label={t("searchLabel")}
        placeholder={t("searchPlaceholder")}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        wrapperClassName="px-3"
      />
      <div ref={results} className="flex flex-col gap-5">
        {groups.map((g) => (
          <div key={g.slug} className="flex flex-col gap-0.5">
            <span
              id={`docs-group-${g.slug}`}
              lang={contentLang(g)}
              data-flip={g.slug}
              className="text-12 text-subtle px-2.5 pb-1.5 font-mono font-semibold uppercase"
            >
              {g.title}
            </span>
            <ul
              aria-labelledby={`docs-group-${g.slug}`}
              className="m-0 flex list-none flex-col gap-0.5 p-0"
            >
              {g.items.map((item) => {
                const current = g.slug === group && item.slug === slug;
                return (
                  <li key={item.slug} data-flip={`${g.slug}/${item.slug}`}>
                    <Link
                      href={docHref(g.slug, item.slug)}
                      lang={contentLang(g)}
                      aria-current={current ? "page" : undefined}
                      className={cn(
                        "touch-target text-14 block rounded-sm px-2.5 py-[9px]",
                        current
                          ? "bg-accent-soft text-fg hover:text-fg"
                          : "text-subtle hover:text-body",
                      )}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        {groups.length === 0 ? (
          <EmptyResults
            className="px-3 py-6"
            action={<EmptyResetButton onClick={() => setQuery("")} />}
          />
        ) : null}
      </div>
    </nav>
  );
}
