import type { Schemas } from "@kubesec/api-client";
import { AdminPageHeader, Badge, DataTable, EmptyState } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { Panel } from "@/components/panel";
import { VisualCreate, VisualImport } from "@/components/visual/visual-create";
import { localeNames, locales } from "@/i18n/config";
import { load } from "@/lib/api";
import { formatsFor } from "@/lib/format";
import { routes } from "@/lib/navigation";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";
import { visualStateTone } from "@/lib/tones";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("visuals");
  return { title: t("title") };
}

/**
 * /content/visual — not designed (step 21, D-19.77): the visual lessons with the languages each
 * has and the state of its working copy; what waits for review; a new one by slug or from a file.
 */
export default async function VisualLessonsPage() {
  const [visuals, review, t, locale] = await Promise.all([
    load((api) => api.GET("/api/v1/admin/visual-lessons")),
    load((api) => api.GET("/api/v1/admin/visual-lessons/review")),
    getTranslations("visuals"),
    getLocale(),
  ]);
  const f = formatsFor(locale);
  const title = (row: { title?: string | null; slug: string }) => row.title || row.slug;

  return (
    <>
      <AdminPageHeader title={t("title")} subtitle={t("subtitle")} />
      {review.length > 0 ? (
        <Panel id="visual-review" title={t("review.title", { count: review.length })}>
          <ul className="m-0 flex list-none flex-col gap-2 p-0" data-review>
            {review.map((item) => (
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
                  {t(item.first ? "review.first" : "review.update")}
                </Badge>
                <span className="text-13 text-subtle">
                  {t("review.sent", { date: f.dateTime(item.submittedAt) })}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}
      {visuals.length ? (
        <DataTable
          caption={t("list.table")}
          minWidth={860}
          rows={visuals}
          rowKey={(row) => row.id}
          columns={[
            {
              key: "lesson",
              header: t("list.lesson"),
              className: primaryCell,
              cell: (row: Schemas["VisualSummary"]) => (
                <span className="flex flex-col gap-0.5">
                  <Link
                    href={routes.visualLesson(row.id)}
                    className="text-fg hover:text-accent touch-target underline underline-offset-2"
                  >
                    <span lang="uz">{title(row)}</span>
                  </Link>
                  <span className="text-13 text-subtle font-mono font-normal">{row.slug}</span>
                </span>
              ),
            },
            {
              key: "languages",
              header: t("list.languages"),
              cell: (row: Schemas["VisualSummary"]) => (
                <span className="flex flex-wrap gap-1.5">
                  {locales.map((language) => {
                    const present = row.languages?.[language] ?? false;
                    return (
                      <Badge
                        key={language}
                        tone={present ? "green" : "muted"}
                        className={cellBadge}
                        data-language={language}
                        data-present={present}
                      >
                        <span lang={language}>{localeNames[language]}</span>
                        <span className="visually-hidden">
                          {": "}
                          {t(present ? "list.present" : "list.absent")}
                        </span>
                        <span aria-hidden="true">{present ? " ✓" : " –"}</span>
                      </Badge>
                    );
                  })}
                </span>
              ),
            },
            {
              key: "state",
              header: t("list.state"),
              cell: (row: Schemas["VisualSummary"]) => {
                const state = row.working ?? (row.publishedNumber ? "published" : "missing");
                return (
                  <span className="flex flex-col items-start gap-1.5" data-state={state}>
                    <Badge tone={visualStateTone[state]} className={cellBadge}>
                      {t(`editor.state.${state}`)}
                    </Badge>
                    {row.publishedNumber && row.publishedAt ? (
                      <span className="text-13 text-subtle">
                        {t("list.published", {
                          number: row.publishedNumber,
                          date: f.date(row.publishedAt),
                        })}
                      </span>
                    ) : null}
                  </span>
                );
              },
            },
            {
              key: "lessons",
              header: t("list.lessons"),
              className: bodyCell,
              cell: (row: Schemas["VisualSummary"]) => row.lessons,
            },
          ]}
        />
      ) : (
        <EmptyState title={t("list.empty")} />
      )}
      <VisualCreate />
      <VisualImport />
    </>
  );
}
