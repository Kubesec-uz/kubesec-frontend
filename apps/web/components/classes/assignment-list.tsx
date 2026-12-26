import type { Schemas } from "@kubesec/api-client";
import { Button, Card } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { KindBadge, StatusBadge } from "@/components/classes/status-badge";
import { assignmentHref } from "@/lib/classroom";
import { CONTENT_LANG } from "@/lib/content-lang";
import { useFormat } from "@/lib/format";

/** Assignments with their deadlines; a student's list shows his own status. */
export function AssignmentList({
  assignments,
  teacher = false,
}: {
  assignments: Schemas["Assignment"][];
  teacher?: boolean;
}) {
  const t = useTranslations("classes.assignments");
  const f = useFormat();
  if (assignments.length === 0) return <p className="text-14 text-muted m-0">{t("empty")}</p>;
  return (
    <ul className="m-0 flex list-none flex-col gap-3 p-0">
      {assignments.map((assignment) => {
        const { target } = assignment;
        const href = assignmentHref(target);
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
                <span lang={CONTENT_LANG} className="text-15 text-fg font-semibold">
                  {target.title ?? target.courseTitle}
                </span>
                {(target.kind === "lesson" || target.kind === "quiz") && target.courseTitle ? (
                  <span lang={CONTENT_LANG} className="text-12 text-subtle">
                    {target.courseTitle}
                  </span>
                ) : null}
                <span className="text-12 text-muted">
                  {assignment.dueAt ? t("due", { date: f.dateTime(assignment.dueAt) }) : t("noDue")}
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
              {href && !teacher ? (
                <Button asChild variant="outline" size="sm">
                  <Link href={href}>{t("open")}</Link>
                </Button>
              ) : null}
            </li>
          </Card>
        );
      })}
    </ul>
  );
}
