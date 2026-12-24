import { Breadcrumb, cn, pageOutline, ReadingProgress } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { cache } from "react";
import { Comments, commentsCursor, type CommentsSearch } from "@/components/comments";
import { DocsSidebar } from "@/components/docs/docs-sidebar";
import { PageGlow } from "@/components/page-glow";
import { Outline } from "@/components/reading/outline";
import { FallbackNotice, ReadingContent } from "@/components/reading/reading-content";
import { defaultLocale, locales } from "@/i18n/config";
import { Link, permanentRedirect } from "@/i18n/navigation";
import { PageAlternates } from "@/i18n/page-alternates";
import { loadOptional } from "@/lib/api";
import { contentLang, readingMeasure } from "@/lib/content-lang";
import { docPathParam, getDocPage, getDocsTree, sectionsAbove } from "@/lib/docs";
import { formatters } from "@/lib/format";
import { docHref, localizedHref } from "@/lib/routes";

type Params = { params: Promise<{ slug: string[] }> };

/**
 * The page of the address, in the page's language. An address the page had before, or has in
 * another language, answers with the current one (`redirectTo`, backend D-243): the browser is
 * sent there for good (308), so old links and a switched language land on the right address.
 */
const pageOf = cache(async (params: Params["params"]) => {
  const path = docPathParam((await params).slug);
  const page = await getDocPage(path);
  if (page.redirectTo && page.redirectTo !== path) {
    permanentRedirect({ href: docHref(page.redirectTo), locale: await getLocale() });
  }
  return page;
});

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const page = await pageOf(params);
  // The page has its own address in each language (hreflang), unlike the rest of the site.
  const languages = Object.fromEntries(
    locales.map((locale) => [locale, localizedHref(locale, docHref(page.alternates[locale]))]),
  );
  return {
    title: page.title,
    description: page.summary || undefined,
    alternates: {
      canonical: localizedHref(page.locale, docHref(page.alternates[page.locale])),
      languages: {
        ...languages,
        "x-default": localizedHref(defaultLocale, docHref(page.alternates[defaultLocale])),
      },
    },
  };
}

const neighbour =
  "border-line-strong text-15 text-body-alt hover:border-line-stronger hover:text-fg rounded-md border px-[18px] py-3.5 wrap-anywhere";

/**
 * Docs.dc.html: the tree, the article, "on this page". The text is the reading blocks of step
 * 21 in a column of about 70 characters; under it the date of the last change, the list of its
 * published revisions, the neighbours and the comments (kept by `commentKey`, which does not
 * change when the page moves).
 */
export default async function DocPage({
  params,
  searchParams,
}: Params & { searchParams: CommentsSearch }) {
  const [page, tree, cursor] = await Promise.all([
    pageOf(params),
    getDocsTree(),
    commentsCursor(searchParams),
  ]);
  const [history, t, tr, tc, f] = await Promise.all([
    loadOptional((api) =>
      api.GET("/api/v1/docs/history", { params: { query: { path: page.path } } }),
    ),
    getTranslations("docs"),
    getTranslations("reading"),
    getTranslations("common"),
    getLocale().then(formatters),
  ]);
  const { previous, next } = page;
  const lang = contentLang(page);
  const href = docHref(page.path);
  const paths = Object.fromEntries(
    locales.map((locale) => [locale, docHref(page.alternates[locale])]),
  );

  return (
    <>
      <PageGlow />
      <PageAlternates paths={paths} />
      <div className="mx-auto flex max-w-[1280px] flex-wrap">
        <DocsSidebar tree={tree} current={page.path} />

        {/* Narrower than the board's 760px: the column holds 65 to 75 characters a line. */}
        <main
          data-reading-page=""
          className={cn(
            "text-16 text-body box-content flex min-w-0 flex-[999_1_480px] flex-col gap-5 px-12 pt-9 pb-20 leading-[1.75] max-sm:px-6",
            readingMeasure(lang),
          )}
        >
          <ReadingProgress />
          <Breadcrumb
            separator="slash"
            label={tc("breadcrumb")}
            items={[
              { label: t("root") },
              ...sectionsAbove(tree, page.path).map((section) => ({
                label: <span data-i18n-skip="">{section.title}</span>,
              })),
              { label: <span lang={lang}>{page.title}</span> },
            ]}
          />
          <h1
            lang={lang}
            className="font-heading text-40 text-fg m-0 leading-[1.15] font-bold wrap-anywhere"
          >
            {page.title}
          </h1>
          {page.summary ? (
            <p lang={lang} className="text-18 text-subtle m-0">
              {page.summary}
            </p>
          ) : null}
          {page.localeFallback ? <FallbackNotice /> : null}

          <ReadingContent blocks={page.blocks} lang={lang} />

          <div className="text-14 text-subtle flex flex-col gap-2 pt-2">
            <span>{t("updated", { date: f.date(page.updatedAt) })}</span>
            {history && history.length > 0 ? (
              <details data-print="hide">
                <summary className="touch-target text-accent hover:text-accent-hover w-fit">
                  {t("history")}
                </summary>
                <ol className="m-0 flex list-none flex-col gap-1 pt-2 pl-4">
                  {history.map((revision) => (
                    <li key={revision.number}>
                      {t("historyItem", { number: revision.number })} ·{" "}
                      <time dateTime={revision.publishedAt}>{f.date(revision.publishedAt)}</time>
                    </li>
                  ))}
                </ol>
              </details>
            ) : null}
          </div>

          <div
            data-print="hide"
            data-i18n-skip=""
            className="border-line flex flex-wrap justify-between gap-3 border-t pt-3"
          >
            {previous ? (
              <Link href={docHref(previous.path)} rel="prev" className={neighbour}>
                <span aria-hidden="true">← </span>
                <span className="visually-hidden">{t("previousPage")}: </span>
                {previous.label}
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link href={docHref(next.path)} rel="next" className={neighbour}>
                <span className="visually-hidden">{t("nextPage")}: </span>
                {next.label}
                <span aria-hidden="true"> →</span>
              </Link>
            ) : null}
          </div>

          <section
            aria-labelledby="comments"
            data-print="hide"
            className="flex flex-col gap-3.5 pt-3"
          >
            <Comments
              target={`doc:${page.commentKey}`}
              path={href}
              placeholder={t("commentPlaceholder")}
              tone="card"
              cursor={cursor}
            />
          </section>
        </main>

        {/* The column keeps its place before the outline's script runs, so nothing moves. */}
        <div className="box-content flex max-w-[240px] min-w-0 flex-[1_1_200px] flex-col px-5 py-9">
          <Outline
            items={pageOutline(page.blocks)}
            label={tr("toc")}
            lang={lang}
            className="min-[1100px]:sticky min-[1100px]:top-6"
          />
        </div>
      </div>
    </>
  );
}
