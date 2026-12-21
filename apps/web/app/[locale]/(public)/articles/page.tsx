import { allPages } from "@kubesec/api-client";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { ArticleBrowser } from "@/components/articles/article-browser";
import { PageGlow } from "@/components/page-glow";
import { ArticlesSkeleton, Loading } from "@/components/skeletons";
import { load, loadOptional } from "@/lib/api";
import { formatters } from "@/lib/format";

export async function generateMetadata(): Promise<Metadata> {
  const [t, tm] = await Promise.all([getTranslations("articles"), getTranslations("meta")]);
  return { title: t("title"), description: tm("articles") };
}

/** Articles.dc.html */
export default function ArticlesPage() {
  return (
    <Loading fallback={<ArticlesSkeleton />}>
      <Articles />
    </Loading>
  );
}

async function Articles() {
  const [t, f] = await Promise.all([getTranslations("articles"), getLocale().then(formatters)]);
  const cards = await allPages((cursor) =>
    load((api) => api.GET("/api/v1/articles", { params: { query: { cursor, limit: 100 } } })),
  );
  const [first, ...rest] = cards.map((card) => ({ ...card, date: f.date(card.publishedAt) }));
  // The newest article is the featured one; its reading time is only on the article itself.
  const article = first
    ? await loadOptional((api) =>
        api.GET("/api/v1/articles/{slug}", { params: { path: { slug: first.slug } } }),
      )
    : null;
  return (
    <>
      <PageGlow />
      <main className="max-w-narrow mx-auto box-content flex flex-col gap-8 px-6 pt-14 pb-24">
        <ArticleBrowser
          featured={first ? { ...first, readMinutes: article?.readMinutes } : undefined}
          cards={rest}
          heading={
            <div className="flex flex-col gap-3">
              <span className="text-13 text-accent font-mono">{t("eyebrow")}</span>
              <h1 className="font-heading text-48 text-fg m-0 font-bold">{t("title")}</h1>
            </div>
          }
        />
      </main>
    </>
  );
}
