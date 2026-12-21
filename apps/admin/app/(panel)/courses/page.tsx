import { AdminPageHeader, Badge, Button, DataTable, EmptyState } from "@kubesec/ui";
import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { contentLang } from "@/components/content";
import { ListSkeleton, Loading } from "@/components/skeletons";
import { EmptyAction } from "@/components/empty-action";
import { FilterLinks } from "@/components/filter-links";
import { Pager } from "@/components/pager";
import { load } from "@/lib/api";
import { formatsFor } from "@/lib/format";
import { routes, withQuery } from "@/lib/navigation";
import { CONTENT_STATUSES } from "@/lib/options";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";
import { contentStatusTone, levelKey, levelTone } from "@/lib/tones";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("courses");
  return { title: t("title") };
}

/** AdminCourses.dc.html — /courses. The status filter is not in the design (as on /exams). */
export default function CoursesPage(props: Parameters<typeof Courses>[0]) {
  const t = useTranslations("courses");
  return (
    <Loading fallback={<ListSkeleton title={t("title")} filters={CONTENT_STATUSES.length + 1} />}>
      <Courses {...props} />
    </Loading>
  );
}

async function Courses({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; cursor?: string }>;
}) {
  const { status: rawStatus, cursor } = await searchParams;
  const status = CONTENT_STATUSES.find((value) => value === rawStatus);
  const [courses, t, locale] = await Promise.all([
    load((api) =>
      api.GET("/api/v1/admin/courses", { params: { query: { status, cursor, limit: 50 } } }),
    ),
    getTranslations("courses"),
    getLocale(),
  ]);
  const f = formatsFor(locale);
  // The API does not count; the number is only known when this page shows all courses.
  const countable = !status && !cursor && !courses.nextCursor;

  return (
    <>
      <AdminPageHeader
        title={t("title")}
        subtitle={countable ? t("count", { n: courses.items.length }) : undefined}
        actions={
          <Button asChild>
            <Link href={routes.newCourse}>{t("add")}</Link>
          </Button>
        }
      />
      <FilterLinks
        label={t("filters")}
        items={[undefined, ...CONTENT_STATUSES].map((key) => ({
          key: key ?? "all",
          label: key ? t(`status.${key}`) : t("all"),
          href: withQuery(routes.courses, { status: key }),
          active: key === status,
        }))}
      />
      {courses.items.length ? (
        <DataTable
          caption={t("title")}
          minWidth={760}
          rows={courses.items}
          rowKey={(row) => row.id}
          columns={[
            {
              key: "title",
              header: t("columns.course"),
              className: primaryCell,
              cell: (row) => (
                <Link
                  href={routes.course(row.id)}
                  lang={contentLang(row)}
                  className="text-fg hover:text-accent-hover"
                >
                  {row.title}
                </Link>
              ),
            },
            { key: "code", header: t("columns.code"), className: bodyCell },
            {
              key: "level",
              header: t("columns.level"),
              cell: (row) => (
                <Badge tone={levelTone(row.level)} className={cellBadge}>
                  {t(`level.${levelKey(row.level)}`)}
                </Badge>
              ),
            },
            {
              key: "students",
              header: t("columns.students"),
              className: bodyCell,
              cell: (row) => f.number(row.students),
            },
            {
              key: "status",
              header: t("columns.status"),
              cell: (row) => (
                <Badge tone={contentStatusTone[row.status]} className={cellBadge}>
                  {t(`status.${row.status}`)}
                </Badge>
              ),
            },
            {
              key: "updated",
              header: t("columns.updated"),
              className: bodyCell,
              cell: (row) => f.date(row.updatedAt),
            },
          ]}
        />
      ) : (
        <EmptyState
          title={t("empty")}
          action={
            <EmptyAction
              filtered={!!status}
              listHref={routes.courses}
              add={{ href: routes.newCourse, label: t("add") }}
            />
          }
        />
      )}
      <Pager path={routes.courses} query={{ status }} cursor={cursor} next={courses.nextCursor} />
    </>
  );
}
