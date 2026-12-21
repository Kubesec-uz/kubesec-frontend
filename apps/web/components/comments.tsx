import { Badge } from "@kubesec/ui";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getSessionUser } from "@/auth";
import { CommentForm } from "@/components/comment-form";
import { HideButton } from "@/components/community/hide-button";
import { loadOptional } from "@/lib/api";
import { CONTENT_LANG } from "@/lib/content-lang";
import { formatters } from "@/lib/format";
import { canHideComments } from "@/lib/moderation";
import { loginHref } from "@/lib/routes";

/** Comments a page shows at once; "Keyingi izohlar" opens the next ones (`?after=`). */
const PAGE = 50;

/** The search parameter of a later page of comments. */
const CURSOR = "after";

/** A page's search parameters (Next.js), of which `Comments` reads `?after=`. */
export type CommentsSearch = Promise<Record<string, string | string[] | undefined>>;

/** The `?after=` of a page that shows comments: the cursor of a later page of them. */
export async function commentsCursor(search: CommentsSearch): Promise<string | undefined> {
  const value = (await search)[CURSOR];
  return typeof value === "string" && value ? value : undefined;
}

const pageHref = (path: string, cursor?: string) =>
  `${path}${cursor ? `?${CURSOR}=${encodeURIComponent(cursor)}` : ""}#comments`;

/**
 * The comments of a page, or the replies of a forum thread, and the form; signed-out visitors get
 * a link to sign in instead. Moderators and administrators get "Yashirish" on each one, teachers
 * on the lessons of their classes (core-api decides, D-117). Authors also see their own comments
 * that a moderator hid, marked so.
 */
export async function Comments({
  target,
  path,
  placeholder,
  tone,
  kind = "comments",
  cursor,
  total,
  closed = false,
}: {
  /** `article:{slug}`, `doc:{group}/{slug}`, `thread:{id}` or `lesson:{id}` */
  target: string;
  path: string;
  placeholder: string;
  tone: "card" | "base";
  kind?: "comments" | "replies";
  /** The page's `?after=`: a later page of comments. */
  cursor?: string;
  /** How many there are in all, when the page knows (a thread's replies). */
  total?: number;
  /** No new comments (a hidden thread, which only its author still sees). */
  closed?: boolean;
}) {
  const [t, tc, tm, f, user, comments] = await Promise.all([
    getTranslations(kind),
    getTranslations("common"),
    getTranslations("moderation"),
    getLocale().then(formatters),
    getSessionUser(),
    loadOptional((api) =>
      api.GET("/api/v1/comments", { params: { query: { target, limit: PAGE, cursor } } }),
    ),
  ]);
  const items = comments?.items ?? [];
  const next = comments?.nextCursor ?? undefined;
  const visible = items.filter((comment) => !comment.hidden).length;
  const count = total ?? (!cursor && !next ? visible : 0);
  const moderator = items.length > 0 && (await canHideComments(user, target));

  return (
    <>
      <h2 id="comments" className="font-heading text-20 text-fg m-0 font-bold">
        {count > 0 ? t("titleCount", { n: count }) : t("title")}
      </h2>
      {comments === null ? (
        <p role="alert" className="text-15 text-subtle m-0 flex flex-wrap gap-x-3 gap-y-1">
          {t("loadError")}
          <Link href={pageHref(path, cursor)} className="text-accent hover:text-accent-hover">
            {t("reload")}
          </Link>
        </p>
      ) : items.length === 0 && !cursor ? (
        <p className="text-15 text-subtle m-0">{t("empty")}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
          {items.map((comment) => {
            const author = comment.authorName ?? tc("anonymous");
            const authorLang = comment.authorName ? CONTENT_LANG : undefined;
            return (
              <li key={comment.id} className="flex gap-3" data-hidden={comment.hidden || undefined}>
                <span aria-hidden="true" className="bg-line size-9 flex-none rounded-full" />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="text-14 text-fg flex flex-wrap items-center gap-x-2 font-semibold">
                    <span>
                      <span lang={authorLang}>{author}</span>{" "}
                      <span className="text-subtle font-normal">· {f.date(comment.createdAt)}</span>
                    </span>
                    {comment.hidden ? (
                      <Badge variant="soft" tone="warning" size="sm" className="font-normal">
                        {tm("ownHidden")}
                      </Badge>
                    ) : moderator ? (
                      <span className="ml-auto font-normal">
                        <HideButton kind="comment" id={comment.id} path={path} author={author} />
                      </span>
                    ) : null}
                  </span>
                  <span
                    lang={CONTENT_LANG}
                    className="text-15 text-body break-words whitespace-pre-line"
                  >
                    {comment.text}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {cursor || next ? (
        <nav aria-label={t("title")} className="text-14 flex flex-wrap justify-between gap-3">
          {cursor ? (
            <Link href={pageHref(path)} className="text-accent hover:text-accent-hover">
              {t("first")}
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link
              href={pageHref(path, next)}
              rel="next"
              className="text-accent hover:text-accent-hover"
            >
              {t("next")}
            </Link>
          ) : null}
        </nav>
      ) : null}
      {closed ? null : user ? (
        <CommentForm
          target={target}
          path={path}
          placeholder={placeholder}
          tone={tone}
          kind={kind}
        />
      ) : (
        <Link
          href={loginHref(path)}
          className="text-15 text-accent hover:text-accent-hover self-start"
        >
          {t("signIn")}
        </Link>
      )}
    </>
  );
}
