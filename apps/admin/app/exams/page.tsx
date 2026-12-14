import { AdminPageHeader, Badge, badgeVariants, Button, cn, DataTable } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { courseStatusTone, type CourseStatus } from "@/lib/mock/courses";
import { adminExams, examBuilder } from "@/lib/mock/exams";
import { routes } from "@/lib/navigation";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";

const statuses: CourseStatus[] = ["published", "draft", "review"];

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("exams");
  return { title: t("title") };
}

/**
 * /exams — design gap (agreed): composed from AdminCourses (header, table) and AdminUsers (filter
 * pills). The filters are links (?status=…). Each title opens its builder; only the POD-210 final
 * exam has one. "+ Yangi imtihon" opens that builder, like "+ Yangi kurs".
 */
export default async function ExamsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const t = await getTranslations("exams");
  const tc = await getTranslations("courses");
  const { status } = await searchParams;
  const active = statuses.find((s) => s === status);
  const rows = active ? adminExams.filter((exam) => exam.status === active) : adminExams;

  return (
    <>
      <AdminPageHeader
        title={t("title")}
        subtitle={t("count")}
        actions={
          <Button asChild>
            <Link href={routes.exam(examBuilder.id)}>{t("add")}</Link>
          </Button>
        }
      />
      <nav aria-label={t("filters")} className="flex flex-wrap gap-2.5">
        {[undefined, ...statuses].map((key) => (
          <Link
            key={key ?? "all"}
            href={key ? `${routes.exams}?status=${key}` : routes.exams}
            aria-current={key === active ? "true" : undefined}
            className={cn(
              badgeVariants({ tone: key === active ? "blue" : "muted" }),
              "touch-target hover:text-fg",
            )}
          >
            {key ? tc(`status.${key}`) : t("all")}
          </Link>
        ))}
      </nav>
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
              <Link href={routes.exam(row.id)} className="text-fg hover:text-accent-hover">
                {row.title}
              </Link>
            ),
          },
          { key: "course", header: t("columns.course"), className: bodyCell },
          { key: "questions", header: t("columns.questions"), className: bodyCell },
          { key: "passMark", header: t("columns.passMark"), className: bodyCell },
          {
            key: "status",
            header: t("columns.status"),
            cell: (row) => (
              <Badge tone={courseStatusTone[row.status]} className={cellBadge}>
                {tc(`status.${row.status}`)}
              </Badge>
            ),
          },
        ]}
      />
    </>
  );
}
