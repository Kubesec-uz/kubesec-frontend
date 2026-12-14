import { AdminPageHeader, Badge, Button, DataTable } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { courseEditor } from "@/lib/mock/course-editor";
import { adminCourses, courseStatusTone, levelTone } from "@/lib/mock/courses";
import { routes } from "@/lib/navigation";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("courses");
  return { title: t("title") };
}

/**
 * AdminCourses.dc.html — /courses. Each title opens its editor route; only POD-210 has one
 * (the others are not found). "+ Yangi kurs" opens that editor, as in the design.
 */
export default async function CoursesPage() {
  const t = await getTranslations("courses");
  return (
    <>
      <AdminPageHeader
        title={t("title")}
        subtitle={t("count")}
        actions={
          <Button asChild>
            <Link href={routes.course(courseEditor.id)}>{t("add")}</Link>
          </Button>
        }
      />
      <DataTable
        caption={t("title")}
        minWidth={760}
        rows={adminCourses}
        rowKey={(row) => row.id}
        columns={[
          {
            key: "title",
            header: t("columns.course"),
            className: primaryCell,
            cell: (row) => (
              <Link href={routes.course(row.id)} className="text-fg hover:text-accent-hover">
                {row.title}
              </Link>
            ),
          },
          { key: "code", header: t("columns.code"), className: bodyCell },
          {
            key: "level",
            header: t("columns.level"),
            cell: (row) => (
              <Badge tone={levelTone[row.level]} className={cellBadge}>
                {t(`level.${row.level}`)}
              </Badge>
            ),
          },
          { key: "students", header: t("columns.students"), className: bodyCell },
          {
            key: "status",
            header: t("columns.status"),
            cell: (row) => (
              <Badge tone={courseStatusTone[row.status]} className={cellBadge}>
                {t(`status.${row.status}`)}
              </Badge>
            ),
          },
          { key: "updated", header: t("columns.updated"), className: bodyCell },
        ]}
      />
    </>
  );
}
