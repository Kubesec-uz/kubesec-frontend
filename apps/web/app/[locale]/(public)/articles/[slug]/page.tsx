import { Avatar, Breadcrumb, ReadingProgress } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { cache } from "react";
import { ShareLinks } from "@/components/articles/share-links";
import { Comments, commentsCursor, type CommentsSearch } from "@/components/comments";
import { PageGlow } from "@/components/page-glow";
import { load } from "@/lib/api";
import { contentLang } from "@/lib/content-lang";
import { formatters } from "@/lib/format";
import { slugParam } from "@/lib/params";
import { routes } from "@/lib/routes";

type Params = { params: Promise<{ slug: string }> };

const getArticle = cache((raw: string) => {
  const slug = slugParam(raw);
  return load((api) => api.GET("/api/v1/articles/{slug}", { params: { path: { slug } } }));
});

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const article = await getArticle((await params).slug);
  return { title: article.title, description: article.excerpt };
}

/** ArticleDetail.dc.html */
export default async function ArticlePage({
  params,
  searchParams,
}: Params & { searchParams: CommentsSearch }) {
  const [article, cursor] = await Promise.all([
    getArticle((await params).slug),
    commentsCursor(searchParams),
  ]);
  const t = await getTranslations("articleDetail");
  const tc = await getTranslations("common");
  const f = formatters(await getLocale());
  const lang = contentLang(article);

  return (
    <>
      <PageGlow />
      <main>
        <article className="mx-auto box-content flex max-w-[760px] flex-col gap-[22px] px-6 pt-14 pb-20">
          <ReadingProgress />
          <Breadcrumb
            label={tc("breadcrumb")}
            className="text-14"
            items={[{ label: t("crumb"), href: routes.articles }, { label: `#${article.tag}` }]}
            renderLink={(href, children) => (
              <Link href={href} className="text-muted hover:text-body">
                {children}
              </Link>
            )}
            currentClassName="text-accent"
          />
          <h1 lang={lang} className="font-heading text-46 text-fg m-0 leading-[1.12] font-bold">
            {article.title}
          </h1>
          <div className="flex items-center gap-3">
            <Avatar size={44} />
            <span className="flex flex-col">
              <span lang={lang} className="text-15 text-fg font-semibold">
                {article.authorName}
              </span>
              <span className="text-13 text-subtle">
                {t("readTime", {
                  date: f.date(article.publishedAt),
                  minutes: article.readMinutes,
                })}
              </span>
            </span>
          </div>
          <div className="rounded-card bg-accent-soft text-13 text-accent-hover flex aspect-[16/8] w-full items-center justify-center">
            {t("cover")}
          </div>

          {article.blocks.map((block, i) =>
            block.type === "h2" ? (
              <h2 key={i} lang={lang} className="font-heading text-26 text-fg m-0 font-bold">
                {block.text}
              </h2>
            ) : block.type === "p" ? (
              <p key={i} lang={lang} className="text-17 text-body m-0 leading-[1.75]">
                {block.text}
              </p>
            ) : (
              <pre
                key={i}
                // Scrollable region: keyboard users need focus to scroll it.
                // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
                tabIndex={0}
                className="border-line bg-code text-14 text-body m-0 overflow-x-auto rounded-md border px-5 py-[18px] font-mono leading-[1.7]"
              >
                {block.text}
              </pre>
            ),
          )}

          <ShareLinks title={article.title} />

          <section
            aria-labelledby="comments"
            className="border-line-strong bg-surface flex flex-col gap-3.5 rounded-xl border px-6 py-[22px]"
          >
            <Comments
              target={`article:${article.slug}`}
              path={`${routes.articles}/${article.slug}`}
              placeholder={t("commentPlaceholder")}
              tone="base"
              cursor={cursor}
            />
          </section>
        </article>
      </main>
    </>
  );
}
