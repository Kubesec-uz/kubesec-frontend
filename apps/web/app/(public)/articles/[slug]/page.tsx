import { Avatar, Breadcrumb, Button, Field, Textarea } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ShareLinks } from "@/components/articles/share-links";
import { PageGlow } from "@/components/page-glow";
import { articles, getArticle } from "@/lib/mock/articles";
import { routes } from "@/lib/navigation";

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return articles.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const article = getArticle((await params).slug);
  return article ? { title: article.title } : {};
}

/** Comments have no API yet: the form posts to a no-op action. */
async function submitComment() {
  "use server";
}

/** ArticleDetail.dc.html — only the featured article is designed. */
export default async function ArticlePage({ params }: Params) {
  const article = getArticle((await params).slug);
  if (!article) notFound();
  const t = await getTranslations("articleDetail");
  const tc = await getTranslations("common");

  return (
    <>
      <PageGlow />
      <main>
        <article className="mx-auto box-content flex max-w-[760px] flex-col gap-[22px] px-6 pt-14 pb-20">
          <Breadcrumb
            label={tc("breadcrumb")}
            className="text-14"
            items={[{ label: t("crumb"), href: routes.articles }, { label: article.tag }]}
            renderLink={(href, children) => (
              <Link href={href} className="text-muted hover:text-body">
                {children}
              </Link>
            )}
            currentClassName="text-accent"
          />
          <h1 className="font-heading text-46 text-fg m-0 leading-[1.12] font-bold">
            {article.title}
          </h1>
          <div className="flex items-center gap-3">
            <Avatar size={44} />
            <span className="flex flex-col">
              <span className="text-15 text-fg font-semibold">{article.author}</span>
              <span className="text-13 text-subtle">
                {t("readTime", { date: article.date, minutes: article.readMinutes })}
              </span>
            </span>
          </div>
          <div className="rounded-card bg-accent-soft text-13 text-accent-hover flex aspect-[16/8] w-full items-center justify-center">
            {t("cover")}
          </div>

          {article.blocks.map((block, i) =>
            block.type === "h2" ? (
              <h2 key={i} className="font-heading text-26 text-fg m-0 font-bold">
                {block.text}
              </h2>
            ) : block.type === "p" ? (
              <p key={i} className="text-17 text-body m-0 leading-[1.75]">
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
            <h2 id="comments" className="font-heading text-20 text-fg m-0 font-bold">
              {t("commentsTitle")}
            </h2>
            <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
              {article.comments.map((comment, i) => (
                <li key={i} className="flex gap-3">
                  <span aria-hidden="true" className="bg-line size-9 flex-none rounded-full" />
                  <div className="flex flex-col gap-1">
                    <span className="text-14 text-fg font-semibold">
                      {comment.user}{" "}
                      <span className="text-subtle font-normal">· {comment.date}</span>
                    </span>
                    <span className="text-15 text-body">{comment.text}</span>
                  </div>
                </li>
              ))}
            </ul>
            <form action={submitComment} className="flex flex-col gap-3.5">
              <Field label={t("commentLabel")}>
                <Textarea
                  name="comment"
                  placeholder={t("commentPlaceholder")}
                  className="bg-base"
                />
              </Field>
              <Button
                type="submit"
                size="md"
                className="text-14 min-h-11 self-start px-[22px] py-0"
              >
                {t("send")}
              </Button>
            </form>
          </section>
        </article>
      </main>
    </>
  );
}
