import type { Schemas } from "@kubesec/api-client";
import { formatDateTime } from "@kubesec/api-client/format";
import { Button, Card } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { KindBadge, StatusBadge } from "@/components/classes/status-badge";
import { routes } from "@/lib/routes";

export type Slugs = Record<string, string>;

/** Assignments with their deadlines; a student's list shows his own status. */
export function AssignmentList({
  assignments,
  slugs,
  teacher = false,
}: {
  assignments: Schemas["Assignment"][];
  slugs: Slugs;
  teacher?: boolean;
}) {
  const t = useTranslations("classes.assignments");
  if (assignments.length === 0) return <p className="text-14 text-muted m-0">{t("empty")}</p>;
  return (
    <ul className="m-0 flex list-none flex-col gap-3 p-0">
      {assignments.map((assignment) => {
        const { target } = assignment;
        const slug = slugs[target.courseId];
        return (
          <Card
            key={assignment.id}
            asChild
            tone="surface"
            className="flex flex-wrap items-center gap-3 p-4"
          >
            <li>
              <KindBadge target={target} />
              <div className="flex min-w-0 flex-1 basis-56 flex-col gap-0.5">
                <span className="text-15 text-fg font-semibold">
                  {target.title ?? target.courseTitle}
                </span>
                {target.kind === "lesson" && target.courseTitle ? (
                  <span className="text-12 text-subtle">{target.courseTitle}</span>
                ) : null}
                <span className="text-12 text-muted">
                  {assignment.dueAt
                    ? t("due", { date: formatDateTime(assignment.dueAt) })
                    : t("noDue")}
                  {assignment.allowLate ? ` · ${t("late")}` : ""}
                </span>
              </div>
              {teacher ? (
                <span className="text-13 text-muted">
                  {t("done", { n: assignment.completedCount ?? 0 })}
                </span>
              ) : assignment.myStatus ? (
                <StatusBadge status={assignment.myStatus} />
              ) : null}
              {slug && !teacher ? (
                <Button asChild variant="outline" size="sm">
                  <Link href={`${routes.courses}/${slug}`}>{t("open")}</Link>
                </Button>
              ) : null}
            </li>
          </Card>
        );
      })}
    </ul>
  );
}
