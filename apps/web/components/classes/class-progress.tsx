import type { Schemas } from "@kubesec/api-client";
import { Button, DataTable, Field, Select, type Column } from "@kubesec/ui";
import { getLocale, getTranslations } from "next-intl/server";
import { CONTENT_LANG } from "@/lib/content-lang";
import { formatters } from "@/lib/format";

const KINDS = ["video", "text", "lab", "quiz"] as const;
const isKind = (kind: string): kind is (typeof KINDS)[number] =>
  (KINDS as readonly string[]).includes(kind);

/**
 * "Darslar boʻyicha progress": how far the class is with each lesson of the assigned courses and
 * with each assigned lab (`GET /classes/{id}/progress`, backend D-256). The course is chosen
 * with a form that reloads the page (`?course=`), so it works without scripts. Not on the board.
 */
export async function ClassProgress({
  progress,
  courses,
  courseId,
}: {
  progress: Schemas["ClassProgress"];
  /** The courses the class's assignments name, for the picker. */
  courses: { id: string; title: string }[];
  /** The chosen course; `null` shows every course and the labs. */
  courseId: string | null;
}) {
  const [t, tk, f] = await Promise.all([
    getTranslations("classes.progressByLesson"),
    getTranslations("classes.kind"),
    getLocale().then(formatters),
  ]);
  const of = (n: number) => t("of", { n, total: progress.students });
  const lessonColumns: Column<Schemas["LessonCount"]>[] = [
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
    { key: "done", header: t("done"), align: "right", cell: (lesson) => of(lesson.done) },
    { key: "started", header: t("started"), align: "right", cell: (lesson) => of(lesson.started) },
    {
      key: "score",
      header: t("score"),
      align: "right",
      cell: (lesson) =>
        lesson.averageScorePercent == null ? "—" : f.percent(lesson.averageScorePercent),
    },
  ];
  const labColumns: Column<Schemas["LabCount"]>[] = [
    {
      key: "title",
      header: t("lab"),
      cell: (lab) =>
        lab.title ? (
          <span lang={CONTENT_LANG} className="text-fg">
            {lab.title}
          </span>
        ) : (
          t("deletedLab")
        ),
    },
    { key: "done", header: t("done"), align: "right", cell: (lab) => of(lab.done) },
    { key: "started", header: t("started"), align: "right", cell: (lab) => of(lab.started) },
  ];
  const nothing = progress.courses.length === 0 && progress.labs.length === 0;

  return (
    <section
      id="progress"
      aria-labelledby="class-progress-title"
      className="flex min-w-0 scroll-mt-6 flex-col gap-3.5"
    >
      <h2 id="class-progress-title" className="font-heading text-20 text-fg m-0 font-bold">
        {t("title")}
      </h2>
      <p className="text-14 text-muted m-0">{t("text")}</p>
      {courses.length > 1 ? (
        <form method="get" action="#progress" className="flex flex-wrap items-end gap-3">
          <Field label={t("course")} className="min-w-0 flex-1 basis-60">
            <Select name="course" defaultValue={courseId ?? ""}>
              <option value="">{t("allCourses")}</option>
              {courses.map((course) => (
                <option key={course.id} lang={CONTENT_LANG} value={course.id}>
                  {course.title}
                </option>
              ))}
            </Select>
          </Field>
          <Button type="submit" variant="outline" size="md">
            {t("show")}
          </Button>
        </form>
      ) : null}
      {nothing ? <p className="text-14 text-body m-0">{t("empty")}</p> : null}
      {progress.courses.map((course) => (
        <div key={course.courseId} className="flex min-w-0 flex-col gap-2.5">
          <h3 lang={CONTENT_LANG} className="text-16 text-fg m-0 font-semibold">
            {course.title}
          </h3>
          <DataTable
            caption={t("lessonsOf", { title: course.title })}
            columns={lessonColumns}
            rows={course.lessons}
            rowKey={(lesson) => lesson.lessonId}
            minWidth={560}
          />
        </div>
      ))}
      {progress.labs.length > 0 ? (
        <div className="flex min-w-0 flex-col gap-2.5">
          <h3 className="text-16 text-fg m-0 font-semibold">{t("labs")}</h3>
          <DataTable
            caption={t("labs")}
            columns={labColumns}
            rows={progress.labs}
            rowKey={(lab) => lab.templateId}
            minWidth={480}
          />
        </div>
      ) : null}
    </section>
  );
}
