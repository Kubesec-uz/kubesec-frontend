import { AdminPageHeader, Badge, Button, Field, Input, Textarea } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Panel } from "@/components/panel";
import { courseEditor, lessonKindTone } from "@/lib/mock/course-editor";
import { courseStatusTone } from "@/lib/mock/courses";
import { missingTarget } from "@/lib/mock/targets";
import { webUrl } from "@/lib/web";
import { outlineButton } from "@/lib/buttons";

/** No API yet: "Saqlash" posts to a no-op action (agreed). */
async function saveCourse() {
  "use server";
}

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return id === courseEditor.id ? { title: courseEditor.title } : {};
}

/**
 * AdminCourseEditor.dc.html — /courses/[id], only for POD-210. "Oldindan ko'rish" opens the
 * public course page; "+ dars" and "+ Modul qo'shish" are `#` until the editor has an API.
 * The design's form fields grow to 220px in its column (a flex-basis leak); here they take
 * their own height.
 */
export default async function CourseEditorPage({ params }: Props) {
  const { id } = await params;
  if (id !== courseEditor.id) notFound();
  const t = await getTranslations("courseEditor");
  const tc = await getTranslations("courses");
  const c = courseEditor;

  return (
    <>
      <AdminPageHeader
        title={c.title}
        subtitle={t("breadcrumb", { code: c.code })}
        actions={
          <>
            <Badge tone={courseStatusTone[c.status]}>{tc(`status.${c.status}`)}</Badge>
            <Button asChild {...outlineButton}>
              <a href={webUrl(c.publicPath)}>{t("preview")}</a>
            </Button>
            <Button type="submit" form="course-form">
              {t("save")}
            </Button>
          </>
        }
      />
      <div className="flex flex-wrap items-start gap-[18px]">
        <Panel
          id="structure"
          title={t("structure")}
          className="box-content min-w-0 flex-[999_1_460px]"
        >
          {c.modules.map((module) => (
            <div
              key={module.title}
              className="border-line bg-base flex flex-col gap-2 rounded-lg border p-3.5"
            >
              <div className="text-15 text-fg flex justify-between font-semibold">
                <span>
                  <Handle />
                  {module.title}
                </span>
                <a
                  href={missingTarget}
                  aria-label={t("addLessonTo", { module: module.title })}
                  className="touch-target text-13 text-accent hover:text-accent-hover font-medium"
                >
                  {t("addLesson")}
                </a>
              </div>
              {module.lessons.map((lesson) => (
                <div
                  key={lesson.title}
                  className="rounded-input bg-surface text-14 text-body flex items-center justify-between gap-3 px-3 py-2.5"
                >
                  <span>
                    <Handle />
                    {lesson.title}
                  </span>
                  <Badge tone={lessonKindTone[lesson.kind]}>{t(`kind.${lesson.kind}`)}</Badge>
                </div>
              ))}
            </div>
          ))}
          <Button asChild {...outlineButton} className="justify-start px-[22px]">
            <a href={missingTarget}>{t("addModule")}</a>
          </Button>
        </Panel>
        <Panel id="details" title={t("details")} className="box-content min-w-0 flex-[1_1_360px]">
          <form id="course-form" action={saveCourse} className="flex flex-col gap-3">
            <Field label={t("fields.name")}>
              <Input size="md" name="name" defaultValue={c.fields.name} />
            </Field>
            <Field label={t("fields.code")}>
              <Input size="md" name="code" defaultValue={c.fields.code} />
            </Field>
            <Field label={t("fields.level")}>
              <Input size="md" name="level" defaultValue={c.fields.level} />
            </Field>
            <Field label={t("fields.price")}>
              <Input size="md" name="price" defaultValue={c.fields.price} />
            </Field>
            <Field label={t("fields.description")}>
              <Textarea name="description" rows={4} defaultValue={c.fields.description} />
            </Field>
            <div className="border-line-stronger bg-base text-13 text-subtle flex aspect-video w-full items-center justify-center rounded-md border border-dashed">
              {t("cover")}
            </div>
          </form>
        </Panel>
      </div>
    </>
  );
}

/** The drag handle "⋮⋮" before modules and lessons (reordering is not built yet). */
function Handle() {
  return <span aria-hidden="true">⋮⋮&nbsp; </span>;
}
