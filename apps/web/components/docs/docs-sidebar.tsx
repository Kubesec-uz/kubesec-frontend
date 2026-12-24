import { cn, SearchInput } from "@kubesec/ui";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { DocNode } from "@/lib/docs";
import { docHref, docsSearchHref, localizedHref } from "@/lib/routes";
import { isLocale } from "@/i18n/config";

const holds = (node: DocNode, path?: string): boolean =>
  node.kind === "page" ? node.path === path : node.children.some((child) => holds(child, path));

/**
 * The docs tree, up to four levels. A section is a native disclosure (`details`): it opens and
 * closes without scripts and with the keyboard. The first level starts open, as the board draws
 * its groups; a deeper section starts open only when the open page is inside it.
 *
 * The tree's titles have no `lang`: the API sends them in the page's language where a
 * translation exists and in Uzbek where not, without saying which (`data-i18n-skip` keeps the
 * leftover check off them).
 */
export function DocTree({
  nodes,
  current,
  depth = 0,
}: {
  nodes: DocNode[];
  /** The path of the open page. */
  current?: string;
  depth?: number;
}) {
  return (
    <ul className={cn("m-0 flex list-none flex-col gap-0.5 p-0", depth > 1 && "pl-3")}>
      {nodes.map((node) => {
        if (node.kind === "page") {
          if (!node.path) return null;
          const here = node.path === current;
          return (
            <li key={node.id}>
              <Link
                href={docHref(node.path)}
                aria-current={here ? "page" : undefined}
                className={cn(
                  "touch-target text-14 block rounded-sm px-2.5 py-[9px] wrap-anywhere",
                  here ? "bg-accent-soft text-fg hover:text-fg" : "text-subtle hover:text-body",
                )}
              >
                {node.label}
              </Link>
            </li>
          );
        }
        if (node.children.length === 0) return null;
        return (
          <li key={node.id} className={depth === 0 ? "pb-4 last:pb-0" : undefined}>
            <details open={depth === 0 || holds(node, current)} className="group/section">
              <summary
                className={cn(
                  "touch-target flex list-none items-center justify-between gap-2 rounded-sm px-2.5 py-1.5 [&::-webkit-details-marker]:hidden",
                  depth === 0
                    ? "text-12 text-subtle font-mono font-semibold uppercase"
                    : "text-14 text-body font-medium",
                )}
              >
                <span className="wrap-anywhere">{node.title}</span>
                <span
                  aria-hidden="true"
                  className="text-subtle flex-none font-mono group-open/section:rotate-90 motion-safe:transition-transform"
                >
                  ›
                </span>
              </summary>
              <DocTree nodes={node.children} current={current} depth={depth + 1} />
            </details>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * The search field of the docs: a plain form to the search page (`?q=`), so it works without
 * scripts and its results have an address. The form's action carries the language itself.
 */
export async function DocsSearch({ query, className }: { query?: string; className?: string }) {
  const [t, locale] = await Promise.all([getTranslations("docs"), getLocale()]);
  return (
    <form
      role="search"
      method="get"
      action={isLocale(locale) ? localizedHref(locale, docsSearchHref()) : docsSearchHref()}
      className={className}
    >
      <SearchInput
        tone="card"
        name="q"
        label={t("searchLabel")}
        placeholder={t("searchPlaceholder")}
        defaultValue={query}
        // The API takes 2 to 100 characters; the search page says so for a shorter query.
        maxLength={100}
        enterKeyHint="search"
        wrapperClassName="px-3"
      />
    </form>
  );
}

/** Docs.dc.html left column: the search field, then the tree. Not printed. */
export async function DocsSidebar({
  tree,
  current,
  query,
}: {
  tree: DocNode[];
  current?: string;
  /** On the search page: what was searched for. */
  query?: string;
}) {
  const t = await getTranslations("docs");
  return (
    <nav
      aria-label={t("root")}
      data-print="hide"
      className="border-line box-content flex max-w-[280px] min-w-0 flex-[1_1_240px] flex-col gap-5 border-r px-5 py-7"
    >
      <DocsSearch query={query} />
      <div data-i18n-skip="">
        <DocTree nodes={tree} current={current} />
      </div>
    </nav>
  );
}
