import type { Schemas } from "@kubesec/api-client";
import { AdminPageHeader, Badge, DataTable, EmptyState } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { loadNames } from "@/components/content/editor/parts";
import { Panel } from "@/components/panel";
import { localeNames } from "@/i18n/config";
import { load, loadOptional } from "@/lib/api";
import { formatsFor } from "@/lib/format";
import { routes } from "@/lib/navigation";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";

type Item = Schemas["ContentReviewItem"];

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("contentEditor");
  return { title: t("queue.title") };
}

/** A lesson opens in its course's editor, a docs page in the docs editor; both in review mode. */
const hrefOf = (item: Item) =>
  item.kind === "lesson" && item.courseId
    ? routes.lesson(item.courseId, item.id, item.locale, true)
    : item.kind === "doc"
      ? routes.docsPage(item.id, item.locale, true)
      : null;

/**
 * /content/review — not designed (step 21): the texts of lessons and docs pages that were sent
 * for review, the one waiting longest first. Each opens in its editor with what readers have now
 * beside what was sent. Under them are the visual lessons that wait (they have a queue of their
 * own in the API), each a link to its editor.
 */
export default async function ReviewQueuePage() {
  const [items, visuals, t, tv, locale] = await Promise.all([
    load((api) => api.GET("/api/v1/admin/content/review")),
    // Visual lessons have a queue of their own in the API; this page shows both.
    loadOptional((api) => api.GET("/api/v1/admin/visual-lessons/review")),
    getTranslations("contentEditor"),
    getTranslations("visuals.review"),
    getLocale(),
  ]);
  const f = formatsFor(locale);
  const names = await loadNames(items.map((item) => item.submittedBy));
  // The API answers oldest first; kept so even if that ever changes.
  const rows = [...items].sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));

  return (
    <>
      <AdminPageHeader title={t("queue.title")} subtitle={t("queue.subtitle")} />
      {rows.length === 0 ? (
        <EmptyState title={t("queue.empty")} />
      ) : (
        <DataTable
          caption={t("queue.table")}
          minWidth={900}
          rows={rows}
          rowKey={(row) => row.revision}
          columns={[
            {
              key: "title",
              header: t("queue.text"),
              className: primaryCell,
              cell: (row) => {
                const href = hrefOf(row);
                const name = <span lang={row.locale}>{row.title}</span>;
                return (
                  <span className="flex flex-col gap-0.5">
                    {href ? (
                      <Link
                        href={href}
                        className="text-accent hover:text-accent-hover touch-target underline underline-offset-2"
                      >
                        {name}
                      </Link>
                    ) : (
                      name
                    )}
                    {row.first ? (
                      <span className="text-13 text-subtle font-normal">{t("queue.first")}</span>
                    ) : null}
                  </span>
                );
              },
            },
            {
              key: "kind",
              header: t("queue.kind"),
              cell: (row) => (
                <Badge tone={row.kind === "lesson" ? "blue" : "muted"} className={cellBadge}>
                  {t(`queue.kinds.${row.kind}`)}
                </Badge>
              ),
            },
            {
              key: "course",
              header: t("queue.course"),
              className: bodyCell,
              cell: (row) => row.courseTitle ?? "—",
            },
            {
              key: "language",
              header: t("queue.language"),
              className: bodyCell,
              cell: (row) => <span lang={row.locale}>{localeNames[row.locale]}</span>,
            },
            {
              key: "author",
              header: t("queue.author"),
              className: bodyCell,
              cell: (row) => (row.submittedBy ? names.get(row.submittedBy) : null) ?? "—",
            },
            {
              key: "submittedAt",
              header: t("queue.submittedAt"),
              className: bodyCell,
              cell: (row) => f.dateTime(row.submittedAt),
            },
          ]}
        />
      )}
      {visuals && visuals.length > 0 ? (
        <Panel id="visual-review" title={tv("title", { count: visuals.length })}>
          <ul className="m-0 flex list-none flex-col gap-2 p-0" data-visual-review>
            {[...visuals]
              .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt))
              .map((item) => (
                <li
                  key={item.revision}
                  className="text-14 text-body flex flex-wrap items-center gap-2.5"
                >
                  <Link
                    href={routes.visualLesson(item.id)}
                    className="text-accent hover:text-accent-hover touch-target underline underline-offset-2"
                  >
                    <span lang="uz">{item.title || item.slug}</span>
                  </Link>
                  <Badge tone={item.first ? "blue" : "muted"}>
                    {tv(item.first ? "first" : "update")}
                  </Badge>
                  <span className="text-13 text-subtle">
                    {tv("sent", { date: f.dateTime(item.submittedAt) })}
                  </span>
                </li>
              ))}
          </ul>
        </Panel>
      ) : null}
    </>
  );
}
