import { formatDate } from "@kubesec/api-client/format";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { getSessionUser } from "@/auth";
import { CommentForm } from "@/components/comment-form";
import { loadOptional } from "@/lib/api";
import { loginHref } from "@/lib/routes";

/** The comments of a page and the form; signed-out visitors get a link to sign in instead. */
export async function Comments({
  target,
  path,
  placeholder,
  tone,
}: {
  /** `article:{slug}` or `doc:{group}/{slug}` */
  target: string;
  path: string;
  placeholder: string;
  tone: "card" | "base";
}) {
  const [t, tc, user, comments] = await Promise.all([
    getTranslations("comments"),
    getTranslations("common"),
    getSessionUser(),
    loadOptional((api) =>
      api.GET("/api/v1/comments", { params: { query: { target, limit: 100 } } }),
    ),
  ]);
  const items = comments?.items ?? [];
  return (
    <>
      <h2 id="comments" className="font-heading text-20 text-fg m-0 font-bold">
        {items.length > 0 ? t("titleCount", { n: items.length }) : t("title")}
      </h2>
      {items.length > 0 ? (
        <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
          {items.map((comment) => (
            <li key={comment.id} className="flex gap-3">
              <span aria-hidden="true" className="bg-line size-9 flex-none rounded-full" />
              <div className="flex min-w-0 flex-col gap-1">
                <span className="text-14 text-fg font-semibold">
                  {comment.authorName ?? tc("anonymous")}{" "}
                  <span className="text-subtle font-normal">· {formatDate(comment.createdAt)}</span>
                </span>
                <span className="text-15 text-body break-words whitespace-pre-line">
                  {comment.text}
                </span>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {user ? (
        <CommentForm target={target} path={path} placeholder={placeholder} tone={tone} />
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
