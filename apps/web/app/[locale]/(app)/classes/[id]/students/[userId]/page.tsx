import type { Schemas } from "@kubesec/api-client";
import { DataTable, StatTile, type Column } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { LearnerHeader } from "@/components/app/learner-header";
import { KindBadge, StatusBadge } from "@/components/classes/status-badge";
import { Link } from "@/i18n/navigation";
import { load } from "@/lib/api";
import { lessonState } from "@/lib/classroom";
import { CONTENT_LANG } from "@/lib/content-lang";
import { formatters } from "@/lib/format";
import { uuidParam } from "@/lib/params";
import { routes } from "@/lib/routes";

type Params = Promise<{ id: string; userId: string }>;

const KINDS = ["video", "text", "lab", "quiz"] as const;
const isKind = (kind: string): kind is (typeof KINDS)[number] =>
  (KINDS as readonly string[]).includes(kind);

const loadProgress = (id: string, userId: string) =>
  load((api) =>
    api.GET("/api/v1/classes/{id}/students/{user_id}/progress", {
      params: { path: { id, user_id: userId } },
    }),
  );

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id, userId } = await params;
  const [t, progress] = await Promise.all([
    getTranslations("classes.student"),
    loadProgress(uuidParam(id), uuidParam(userId)),
  ]);
  return { title: t("title", { name: progress.student.name ?? t("unnamed") }) };
}

/**
 * /classes/[id]/students/[userId]: one student's work in a class, for the class's teachers
 * (`GET /classes/{id}/students/{userId}/progress`, backend D-256). A student of the class gets
 * the API's 403 (the error page), anyone else its 404 (the not-found page). Not on the board:
 * the class page's tiles and tables.
 */
export default async function StudentProgressPage({ params }: { params: Params }) {
  const { id: rawId, userId: rawUser } = await params;
  const id = uuidParam(rawId);
  const userId = uuidParam(rawUser);
  const path = { params: { path: { id } } };
  const [t, tk, f, progress, detail, assignments] = await Promise.all([
    getTranslations("classes.student"),
    getTranslations("classes.kind"),
    getLocale().then(formatters),
    loadProgress(id, userId),
    load((api) => api.GET("/api/v1/classes/{id}", path)),
    load((api) => api.GET("/api/v1/classes/{id}/assignments", path)),
  ]);
  const name = progress.student.name;
  const byId = new Map(assignments.map((assignment) => [assignment.id, assignment]));

  const assignmentColumns: Column<Schemas["GradebookCell"]>[] = [
    {
      key: "target",
      header: t("assignment"),
      cell: (cell) => {
        const assignment = byId.get(cell.assignmentId);
        if (!assignment) return t("deleted");
        return (
          <span className="flex flex-wrap items-center gap-2">
            <KindBadge target={assignment.target} />
            <span lang={CONTENT_LANG} className="text-fg">
              {assignment.target.title ?? assignment.target.courseTitle ?? t("deleted")}
            </span>
          </span>
        );
      },
    },
    {
      key: "due",
      header: t("due"),
      cell: (cell) => {
        const due = byId.get(cell.assignmentId)?.dueAt;
        return due ? f.dateTime(due) : "—";
      },
    },
    { key: "status", header: t("status"), cell: (cell) => <StatusBadge status={cell.status} /> },
    {
      key: "completed",
      header: t("completed"),
      cell: (cell) => (cell.completedAt ? f.dateTime(cell.completedAt) : "—"),
    },
  ];
  const lessonColumns: Column<Schemas["StudentLesson"]>[] = [
    {
      key: "title",
      header: t("lesson"),
      cell: (lesson) => (
        <span className="flex flex-col gap-0.5">
          <span lang={CONTENT_LANG} className="text-fg">
            {lesson.title}
          </span>
          <span className="text-12 text-subtle">
            {isKind(lesson.kind) ? tk(lesson.kind) : lesson.kind}
          </span>
        </span>
      ),
    },
    {
      key: "state",
      header: t("state"),
      cell: (lesson) => {
        const state = lessonState(lesson);
        return (
          <span className={state === "done" ? "text-green-light" : "text-body"}>
            {t(state)}
            {lesson.completedAt ? ` · ${f.date(lesson.completedAt)}` : ""}
          </span>
        );
      },
    },
    {
      key: "score",
      header: t("score"),
      align: "right",
      cell: (lesson) => (lesson.scorePercent == null ? "—" : f.percent(lesson.scorePercent)),
    },
    {
      key: "activity",
      header: t("activity"),
      align: "right",
      cell: (lesson) => (lesson.lastActivityAt ? f.dateTime(lesson.lastActivityAt) : "—"),
    },
  ];
  const labColumns: Column<Schemas["StudentLab"]>[] = [
    {
      key: "title",
      header: t("lab"),
      cell: (lab) =>
        lab.title ? (
          <span lang={CONTENT_LANG} className="text-fg">
            {lab.title}
          </span>
        ) : (
          t("deleted")
        ),
    },
    {
      key: "state",
      header: t("state"),
      cell: (lab) => {
        const state = lessonState(lab);
        return (
          <span className={state === "done" ? "text-green-light" : "text-body"}>
            {state === "done" ? t("passed") : t(state)}
            {lab.passedAt ? ` · ${f.date(lab.passedAt)}` : ""}
          </span>
        );
      },
    },
    {
      key: "activity",
      header: t("activity"),
      align: "right",
      cell: (lab) => (lab.lastActivityAt ? f.dateTime(lab.lastActivityAt) : "—"),
    },
  ];
  const heading = "font-heading text-20 text-fg m-0 font-bold";

  return (
    <>
      <div className="bg-app-hero">
        <LearnerHeader />
        <section
          aria-labelledby="student-title"
          className="max-w-page mx-auto box-content flex flex-col gap-2 px-6 pt-6 pb-8"
        >
          <Link
            href={routes.classPage(id)}
            className="text-14 text-muted hover:text-fg touch-target self-start"
          >
            {t("back")} <span lang={CONTENT_LANG}>({detail.name})</span>
          </Link>
          <h1
            id="student-title"
            className="font-heading text-32 text-fg m-0 font-bold wrap-anywhere"
          >
            {name ? <span lang={CONTENT_LANG}>{name}</span> : t("unnamed")}
          </h1>
        </section>
      </div>
      <main className="max-w-page mx-auto box-content flex flex-col gap-8 px-6 pt-4 pb-16">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <StatTile label={t("progress")} value={f.percent(progress.progressPercent)} />
          <StatTile label={t("joined")} value={f.date(progress.joinedAt)} />
          <StatTile
            label={t("last")}
            value={progress.lastActivityAt ? f.date(progress.lastActivityAt) : t("never")}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-3.5">
          <h2 id="student-assignments" className={heading}>
            {t("assignments")}
          </h2>
          {progress.assignments.length === 0 ? (
            <p className="text-14 text-muted m-0">{t("noAssignments")}</p>
          ) : (
            <DataTable
              caption={t("assignments")}
              columns={assignmentColumns}
              rows={progress.assignments}
              rowKey={(cell) => cell.assignmentId}
              minWidth={620}
            />
          )}
        </div>
        {progress.courses.map((course) => (
          <section
            key={course.courseId}
            aria-labelledby={`student-course-${course.courseId}`}
            className="flex min-w-0 flex-col gap-3.5"
          >
            <h2 id={`student-course-${course.courseId}`} lang={CONTENT_LANG} className={heading}>
              {course.title}
            </h2>
            <DataTable
              caption={t("lessonsOf", { title: course.title })}
              columns={lessonColumns}
              rows={course.lessons}
              rowKey={(lesson) => lesson.lessonId}
              minWidth={640}
            />
          </section>
        ))}
        {progress.labs.length > 0 ? (
          <div className="flex min-w-0 flex-col gap-3.5">
            <h2 id="student-labs" className={heading}>
              {t("labs")}
            </h2>
            <DataTable
              caption={t("labs")}
              columns={labColumns}
              rows={progress.labs}
              rowKey={(lab) => lab.templateId}
              minWidth={520}
            />
          </div>
        ) : null}
      </main>
    </>
  );
}
