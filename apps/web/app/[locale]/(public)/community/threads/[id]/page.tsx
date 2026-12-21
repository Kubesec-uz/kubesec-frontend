import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { cache } from "react";
import { getSessionUser } from "@/auth";
import { Comments, commentsCursor, type CommentsSearch } from "@/components/comments";
import { HideButton } from "@/components/community/hide-button";
import { PageGlow } from "@/components/page-glow";
import { load } from "@/lib/api";
import { contentLang } from "@/lib/content-lang";
import { formatters } from "@/lib/format";
import { canModerate } from "@/lib/moderation";
import { uuidParam } from "@/lib/params";
import { communityHref, routes } from "@/lib/routes";

type Params = { params: Promise<{ id: string }> };

/**
 * A thread; an id that is not one (core-api answers 400) is a missing page, as is a hidden thread,
 * except for its author, who gets it marked hidden (backend D-117).
 */
const getThread = cache((raw: string) => {
  const id = uuidParam(raw);
  return load((api) => api.GET("/api/v1/threads/{id}", { params: { path: { id } } }));
});

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const thread = await getThread((await params).id);
  return { title: thread.title };
}

/**
 * A forum thread: the question as plain text and its replies (comments on `thread:{id}`). The
 * boards have no screen for it; it is built from the article page's parts (frontend decisions).
 */
export default async function ThreadPage({
  params,
  searchParams,
}: Params & { searchParams: CommentsSearch }) {
  const [thread, cursor, t, tc, tm, user, f] = await Promise.all([
    getThread((await params).id),
    commentsCursor(searchParams),
    getTranslations("community"),
    getTranslations("common"),
    getTranslations("moderation"),
    getSessionUser(),
    getLocale().then(formatters),
  ]);
  const lang = contentLang(thread);

  return (
    <>
      <PageGlow />
      <main className="mx-auto box-content flex max-w-[760px] flex-col gap-[22px] px-6 pt-14 pb-20">
        <Link
          href={communityHref("forum")}
          className="text-14 text-subtle hover:text-fg self-start"
        >
          {t("thread.back")}
        </Link>
        <article className="flex flex-col gap-4">
          <Link
            href={communityHref("forum", { tag: thread.tag })}
            className="text-13 text-accent hover:text-accent-hover self-start font-mono font-medium"
          >
            #{thread.tag}
          </Link>
          <h1
            lang={lang}
            className="font-heading text-fg m-0 text-[clamp(28px,5vw,40px)] leading-[1.2] font-bold break-words"
          >
            {thread.title}
          </h1>
          <p className="text-14 text-subtle m-0">
            {t("thread.meta", {
              author: thread.authorName ?? tc("anonymous"),
              date: f.date(thread.createdAt),
            })}
          </p>
          {thread.hidden ? (
            <p
              role="status"
              className="border-line-warning bg-warning-soft text-14 text-body m-0 rounded-md border px-4 py-3"
            >
              {tm("ownHiddenThread")}
            </p>
          ) : null}
          <p
            lang={lang}
            className="text-16 text-body m-0 leading-[1.7] break-words whitespace-pre-line"
          >
            {thread.body}
          </p>
          {canModerate(user) && !thread.hidden ? <HideButton kind="thread" id={thread.id} /> : null}
        </article>

        <section
          aria-labelledby="comments"
          className="border-line-strong bg-surface flex flex-col gap-3.5 rounded-xl border px-6 py-[22px]"
        >
          <Comments
            kind="replies"
            target={`thread:${thread.id}`}
            path={routes.thread(thread.id)}
            placeholder={t("thread.replyPlaceholder")}
            tone="base"
            cursor={cursor}
            total={thread.replies}
            closed={thread.hidden}
          />
        </section>
      </main>
    </>
  );
}
