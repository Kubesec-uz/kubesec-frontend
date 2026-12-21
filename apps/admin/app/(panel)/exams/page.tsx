import { AdminPageHeader, Badge, Button, DataTable, EmptyState } from "@kubesec/ui";
import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { contentLang } from "@/components/content";
import { ListSkeleton, Loading } from "@/components/skeletons";
import { EmptyAction } from "@/components/empty-action";
import { FilterLinks } from "@/components/filter-links";
import { load } from "@/lib/api";
import { formatsFor } from "@/lib/format";
import { routes, withQuery } from "@/lib/navigation";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";
import { contentStatusTone } from "@/lib/tones";

/** The design also has "Ko'rib chiqilmoqda"; exams are only drafts or published. */
const STATUSES = ["published", "draft"] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("exams");
  return { title: t("title") };
}

/**
 * /exams — design gap (agreed): composed from AdminCourses (header, table) and AdminUsers (filter
 * pills). The API sends all exams at once, so the filter is applied here.
 */
export default function ExamsPage(props: Parameters<typeof Exams>[0]) {
  const t = useTranslations("exams");
  return (
    <Loading fallback={<ListSkeleton title={t("title")} filters={STATUSES.length + 1} />}>
      <Exams {...props} />
    </Loading>
  );
}

async function Exams({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status: rawStatus } = await searchParams;
  const status = STATUSES.find((value) => value === rawStatus);
  const [exams, t, tc, locale] = await Promise.all([
    load((api) => api.GET("/api/v1/admin/exams")),
    getTranslations("exams"),
    getTranslations("courses"),
    getLocale(),
  ]);
  const f = formatsFor(locale);
  const rows = status ? exams.filter((exam) => exam.status === status) : exams;

  return (
    <>
      <AdminPageHeader
        title={t("title")}
        subtitle={t("count", { n: exams.length })}
        actions={
          <Button asChild>
            <Link href={routes.newExam}>{t("add")}</Link>
          </Button>
        }
      />
      <FilterLinks
        label={t("filters")}
        items={[undefined, ...STATUSES].map((key) => ({
          key: key ?? "all",
          label: key ? tc(`status.${key}`) : t("all"),
          href: withQuery(routes.exams, { status: key }),
          active: key === status,
        }))}
      />
      {rows.length ? (
        <DataTable
          caption={t("title")}
          minWidth={760}
          rows={rows}
          rowKey={(row) => row.id}
          columns={[
            {
              key: "title",
              header: t("columns.exam"),
              className: primaryCell,
              cell: (row) => (
                <Link
                  href={routes.exam(row.id)}
                  lang={contentLang(row)}
                  className="text-fg hover:text-accent-hover"
                >
                  {row.title}
                </Link>
              ),
            },
            {
              key: "course",
              header: t("columns.course"),
              className: bodyCell,
              cell: (row) => row.courseCode ?? "—",
            },
            {
              key: "questions",
              header: t("columns.questions"),
              className: bodyCell,
              cell: (row) => f.number(row.questions),
            },
            {
              key: "passMark",
              header: t("columns.passMark"),
              className: bodyCell,
              cell: (row) => `${row.passMark}%`,
            },
            {
              key: "status",
              header: t("columns.status"),
              cell: (row) => (
                <Badge tone={contentStatusTone[row.status]} className={cellBadge}>
                  {tc(`status.${row.status}`)}
                </Badge>
              ),
            },
          ]}
        />
      ) : (
        <EmptyState
          title={t("empty")}
          action={
            <EmptyAction
              filtered={!!status}
              listHref={routes.exams}
              add={{ href: routes.newExam, label: t("add") }}
            />
          }
        />
      )}
    </>
  );
}
