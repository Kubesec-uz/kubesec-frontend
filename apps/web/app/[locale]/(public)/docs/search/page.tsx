import { isApiError, unwrap, type Schemas } from "@kubesec/api-client";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { DocsSidebar } from "@/components/docs/docs-sidebar";
import { PageGlow } from "@/components/page-glow";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api";
import { contentLang } from "@/lib/content-lang";
import { getDocsTree } from "@/lib/docs";
import { docHref } from "@/lib/routes";

type Search = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** What the API takes as `q` (backend D-246). */
const MIN = 2;
const MAX = 100;
const LIMIT = 30;

type Outcome =
  | { state: "prompt" | "short" | "error" | "tooMany" }
  | { state: "results"; hits: Schemas["DocSearchHit"][] };

async function queryOf(searchParams: Search["searchParams"]): Promise<string> {
  const { q } = await searchParams;
  return (typeof q === "string" ? q : "").trim().slice(0, MAX);
}

/**
 * The search itself. Its failures are states of this page, not the error page: the reader keeps
 * the field and the tree. 429 is the API's limit of searches per address.
 */
async function search(query: string): Promise<Outcome> {
  if (!query) return { state: "prompt" };
  if (query.length < MIN) return { state: "short" };
  try {
    const client = await api();
    const hits = await unwrap(
      client.GET("/api/v1/docs/search", { params: { query: { q: query, limit: LIMIT } } }),
    );
    return { state: "results", hits };
  } catch (error) {
    if (!isApiError(error)) throw error;
    if (error.status === 429) return { state: "tooMany" };
    if (error.status === 400 || error.status === 422) return { state: "short" };
    console.error("Docs search failed:", error.message);
    return { state: "error" };
  }
}

export async function generateMetadata({ searchParams }: Search): Promise<Metadata> {
  const [query, t] = await Promise.all([queryOf(searchParams), getTranslations("docs.search")]);
  // Result lists are not pages for a search engine.
  return { title: query ? t("titleQuery", { query }) : t("title"), robots: { index: false } };
}

/**
 * /docs/search?q=: the results of the server's full-text search (no board; the Docs board's
 * frame with the tree on the left). Each result is the page's title, its section and an excerpt,
 * all plain text.
 */
export default async function DocsSearchPage({ searchParams }: Search) {
  const query = await queryOf(searchParams);
  const [tree, outcome, t] = await Promise.all([
    getDocsTree(),
    search(query),
    getTranslations("docs.search"),
  ]);

  return (
    <>
      <PageGlow />
      <div className="mx-auto flex max-w-[1280px] flex-wrap">
        <DocsSidebar tree={tree} query={query} />
        <main className="text-16 text-body box-content flex max-w-[680px] min-w-0 flex-[999_1_560px] flex-col gap-5 px-12 pt-9 pb-20 leading-[1.75] max-sm:px-6">
          <h1 className="font-heading text-32 text-fg m-0 leading-[1.2] font-bold wrap-anywhere">
            {query ? t("titleQuery", { query }) : t("title")}
          </h1>
          {outcome.state === "results" ? (
            outcome.hits.length === 0 ? (
              <p role="status" className="text-subtle m-0">
                {t("none")}
              </p>
            ) : (
              <>
                <p role="status" className="text-14 text-subtle m-0">
                  {t("count", { n: outcome.hits.length })}
                </p>
                <ol aria-label={t("results")} className="m-0 flex list-none flex-col gap-3 p-0">
                  {outcome.hits.map((hit) => (
                    <li
                      key={hit.path}
                      lang={contentLang(hit)}
                      className="rounded-card border-line bg-card flex flex-col gap-1.5 border px-5 py-4"
                    >
                      {hit.section ? (
                        <span className="text-12 text-subtle font-mono font-semibold uppercase">
                          {hit.section}
                        </span>
                      ) : null}
                      <Link
                        href={docHref(hit.path)}
                        className="font-heading text-19 font-semibold wrap-anywhere"
                      >
                        {hit.title}
                      </Link>
                      {hit.excerpt ? (
                        <p className="text-15 text-subtle m-0 leading-[1.6] wrap-anywhere">
                          {hit.excerpt}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ol>
              </>
            )
          ) : outcome.state === "error" || outcome.state === "tooMany" ? (
            <p role="alert" className="text-danger-light m-0">
              {t(outcome.state)}
            </p>
          ) : (
            <p role="status" className="text-subtle m-0">
              {t(outcome.state)}
            </p>
          )}
        </main>
      </div>
    </>
  );
}
