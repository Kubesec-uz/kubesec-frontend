"use client";

import type { Schemas } from "@kubesec/api-client";
import {
  CheckboxOption,
  cn,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  Pagination,
  SearchInput,
  useFlip,
} from "@kubesec/ui";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { EmptyResetButton, EmptyResults } from "@/components/empty-results";
import { contentLang } from "@/lib/content-lang";
import { routes } from "@/lib/routes";
import { usePlayStart } from "./play-start";

type Playground = Schemas["PlaygroundCard"];

/** Cards per page (as the board). */
const PAGE_SIZE = 12;

/** The badge's colour by kind: Kubernetes blue, Linux green. */
const TONES: Record<Schemas["EnvironmentKind"], string> = {
  k8s: "bg-accent-soft text-accent",
  linux: "bg-success-soft text-green-light",
};

/** The badge's letters: the first letters of the title's first two words. */
const abbr = (title: string) =>
  title
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0] ?? "")
    .join("")
    .toUpperCase();

/** A playground's filter group: its category, else its kind's name. */
const typeOf = (item: Playground) =>
  item.category ?? (item.kind === "linux" ? "Linux" : "Kubernetes");

const SORTS = ["popular", "newest", "az"] as const;
type Sort = (typeof SORTS)[number];

/**
 * "Barcha lab muhitlari": the playgrounds (`GET /labs/playgrounds`) with the type filter (their
 * categories), search, sort and pages; a card starts its playground and opens the session.
 * "Yangilari" keeps the API's order, as playgrounds carry no date. "A–Z" orders the titles as
 * the page shows them (each in the page's language, or its Uzbek source) by the page's collation.
 */
export function PlayEnvironments({
  playgrounds,
  nav,
}: {
  playgrounds: Playground[];
  /** Above the heading: the sub-navigation of "Erkin muhitlar". */
  nav?: ReactNode;
}) {
  const t = useTranslations("play");
  const tc = useTranslations("common");
  const locale = useLocale();
  const collator = useMemo(() => new Intl.Collator(locale), [locale]);
  const { start, starting, error } = usePlayStart();
  const failedEnv = error
    ? playgrounds.find((env) => env.templateId === error.templateId)
    : undefined;
  const envTypes = [...new Set(playgrounds.map(typeOf))];
  const [types, setTypes] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("popular");
  const [page, setPage] = useState(1);

  const needle = query.trim().toLocaleLowerCase(locale);
  const filtered = playgrounds.filter(
    (env) =>
      (types.length === 0 || types.includes(typeOf(env))) &&
      (!needle || `${env.title} ${env.description}`.toLocaleLowerCase(locale).includes(needle)),
  );
  const sorted =
    sort === "az" ? [...filtered].sort((a, b) => collator.compare(a.title, b.title)) : filtered;
  const narrowed = types.length > 0 || needle !== "";
  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const list = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const clear = () => {
    setTypes([]);
    setQuery("");
    setPage(1);
  };
  // A filter, sort or page change: cards that stay slide to their new places, new ones fade in.
  const results = useRef<HTMLDivElement>(null);
  useFlip(results, [list.map((env) => env.templateId).join(" ")]);

  return (
    <section
      aria-labelledby="envs-title"
      className="max-w-page mx-auto box-content flex flex-col gap-[22px] px-6 pt-7 pb-16"
    >
      {nav}
      <div className="flex flex-wrap items-center justify-between gap-3.5">
        <h2 id="envs-title" className="font-heading text-26 text-fg m-0 font-bold">
          {t("allTitle")}
        </h2>
        <div className="flex flex-wrap gap-2.5">
          <SearchInput
            label={t("search")}
            placeholder={t("searchPlaceholder")}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            // The design's label is content-box: 260px + padding + border.
            wrapperClassName="min-w-[290px]"
          />
          <DropdownMenu>
            <DropdownMenuTrigger aria-label={t("sortValue", { value: t(`sort.${sort}`) })}>
              {t(`sort.${sort}`)}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuRadioGroup value={sort} onValueChange={(v) => setSort(v as Sort)}>
                {SORTS.map((key) => (
                  <DropdownMenuRadioItem key={key} value={key}>
                    {t(`sort.${key}`)}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <div className="flex flex-wrap items-start gap-6">
        <aside className="flex max-w-[260px] min-w-0 flex-[1_1_220px] flex-col gap-1.5">
          <div role="group" aria-labelledby="env-types" className="flex flex-col gap-1.5">
            <span id="env-types" className="text-12 tracking-8 text-subtle pb-1.5 font-semibold">
              {t("typesTitle")}
            </span>
            {envTypes.map((type) => (
              <CheckboxOption
                key={type}
                label={type}
                density="comfortable"
                tone="green"
                size="xs"
                checked={types.includes(type)}
                onCheckedChange={(on) => {
                  setTypes((prev) =>
                    on === true ? [...prev, type] : prev.filter((x) => x !== type),
                  );
                  setPage(1);
                }}
              />
            ))}
          </div>
          <Link
            href={routes.community}
            className="border-line text-12 tracking-5 text-body hover:text-fg mt-3 border-t pt-3.5 font-semibold"
          >
            {t("requestEnv")}
          </Link>
        </aside>
        <div ref={results} className="flex min-w-0 flex-[999_1_600px] flex-col gap-5">
          {error ? (
            <p role="alert" className="text-14 text-danger m-0">
              <span lang={contentLang(failedEnv)}>{failedEnv?.title}</span>: {error.text}
            </p>
          ) : null}
          {list.length > 0 ? (
            <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(260px,100%),1fr))] gap-3.5 p-0">
              {list.map((env) => (
                <li key={env.templateId} data-flip={env.templateId} className="flex">
                  <button
                    type="button"
                    disabled={starting !== null}
                    aria-busy={starting === env.templateId || undefined}
                    onClick={() => start(env.templateId)}
                    className="border-line-strong bg-surface text-body-alt hover:border-line-stronger flex flex-1 items-center gap-3.5 rounded-lg border p-[18px] text-left disabled:cursor-progress"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "text-12 flex size-10 flex-none items-center justify-center rounded-full font-mono font-bold",
                        TONES[env.kind],
                      )}
                    >
                      {abbr(env.title)}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
                      <span className="text-16 text-fg flex items-center gap-2 font-bold">
                        <span lang={contentLang(env)}>{env.title}</span>
                        {env.plan !== "free" ? (
                          <span className="text-11 bg-warning-soft text-warning rounded-sm px-1.5 py-0.5 font-mono font-semibold">
                            {t("pro")}
                          </span>
                        ) : null}
                      </span>
                      <span lang={contentLang(env)} className="text-13 text-muted">
                        {env.description}
                      </span>
                    </span>
                    <span aria-hidden="true" className="text-body">
                      {starting === env.templateId ? "…" : "→"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyResults action={narrowed ? <EmptyResetButton onClick={clear} /> : undefined} />
          )}
          <Pagination
            page={page}
            pageCount={pageCount}
            label={tc("pagination")}
            previousLabel={tc("previous")}
            nextLabel={tc("next")}
            pageLabel={(n) => tc("page", { n })}
            renderLink={(n, children, props) => (
              // Page buttons show the number; "‹ Oldingi" / "Keyingi ›" are strings.
              <button
                key={typeof children === "string" ? children : n}
                type="button"
                onClick={() => setPage(n)}
                {...props}
              >
                {children}
              </button>
            )}
          />
        </div>
      </div>
    </section>
  );
}
