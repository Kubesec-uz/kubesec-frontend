"use client";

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
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useState } from "react";
import { EmptyResults } from "@/components/empty-results";
import {
  envTypes,
  playEnvPageCount,
  playEnvPageSize,
  playEnvs,
  type EnvTone,
  type EnvType,
} from "@/lib/mock/play";
import { routes } from "@/lib/navigation";

const TONES: Record<EnvTone, string> = {
  blue: "bg-accent-soft text-accent",
  green: "bg-success-soft text-green-light",
  warning: "bg-warning-soft text-warning",
  muted: "bg-card text-body",
  sky: "bg-accent-soft text-accent-hover",
  danger: "bg-danger-soft text-danger",
};

const SORTS = ["popular", "newest", "az"] as const;
type Sort = (typeof SORTS)[number];

/**
 * "Barcha lab muhitlari": type filter, search, sort and pages. "Yangilari" keeps the design's
 * order until environments carry a date. The design shows three pages; only the first has
 * environments, so the other two show the empty state until the API provides them.
 */
export function PlayEnvironments({ labHref }: { labHref: string }) {
  const t = useTranslations("play");
  const tc = useTranslations("common");
  const tEmpty = useTranslations("empty");
  const [types, setTypes] = useState<EnvType[]>([]);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("popular");
  const [page, setPage] = useState(1);

  const needle = query.trim().toLocaleLowerCase("uz");
  const filtered = playEnvs.filter(
    (env) =>
      (types.length === 0 || types.includes(env.type)) &&
      (!needle || `${env.name} ${env.description}`.toLocaleLowerCase("uz").includes(needle)),
  );
  const sorted =
    sort === "az" ? [...filtered].sort((a, b) => a.name.localeCompare(b.name, "uz")) : filtered;
  const narrowed = types.length > 0 || needle !== "";
  const pageCount = narrowed
    ? Math.max(1, Math.ceil(sorted.length / playEnvPageSize))
    : playEnvPageCount;
  const list = sorted.slice((page - 1) * playEnvPageSize, page * playEnvPageSize);

  const clear = () => {
    setTypes([]);
    setQuery("");
    setPage(1);
  };

  return (
    <section
      aria-labelledby="envs-title"
      className="max-w-page mx-auto box-content flex flex-col gap-[22px] px-6 pt-7 pb-16"
    >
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
            <DropdownMenuTrigger aria-label={`${t("sortLabel")}: ${t(`sort.${sort}`)}`}>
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
        <div className="flex min-w-0 flex-[999_1_600px] flex-col gap-5">
          {list.length > 0 ? (
            <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(260px,100%),1fr))] gap-3.5 p-0">
              {list.map((env) => (
                <li key={env.abbr} className="flex">
                  <Link
                    href={labHref}
                    className="border-line-strong bg-surface text-body-alt hover:border-line-stronger flex flex-1 items-center gap-3.5 rounded-lg border p-[18px]"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "text-12 flex size-10 flex-none items-center justify-center rounded-full font-mono font-bold",
                        TONES[env.tone],
                      )}
                    >
                      {env.abbr}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
                      <span className="text-16 text-fg font-bold">{env.name}</span>
                      <span className="text-13 text-muted">{env.description}</span>
                    </span>
                    <span aria-hidden="true" className="text-body">
                      →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyResults
              action={
                narrowed ? (
                  <button
                    type="button"
                    onClick={clear}
                    className="touch-target text-14 text-accent hover:text-accent-hover underline"
                  >
                    {tEmpty("reset")}
                  </button>
                ) : undefined
              }
            />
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
