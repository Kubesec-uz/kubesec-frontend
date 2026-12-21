import { AdminPageHeader, Badge, Button } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Content } from "@/components/content";
import { CourseForm } from "@/components/courses/course-form";
import { CourseStatus } from "@/components/courses/course-status";
import { Structure } from "@/components/courses/structure";
import { Panel } from "@/components/panel";
import { loadCourse } from "@/lib/api";
import { outlineButton } from "@/lib/buttons";
import { contentStatusTone } from "@/lib/tones";
import { webUrl } from "@/lib/web";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { title } = await loadCourse((await params).id);
  return { title };
}

/**
 * AdminCourseEditor.dc.html — /courses/[id]. The modules and lessons on the left are saved at
 * once; the course's own fields with "Saqlash". The design's price field is the plan here: the
 * API has no prices per course.
 */
export default async function CourseEditorPage({ params }: Props) {
  const course = await loadCourse((await params).id);
  const t = await getTranslations("courseEditor");
  const tc = await getTranslations("courses");
  const published = course.status === "published";
  // Learners (and so the preview) only see published courses.
  const preview = published ? webUrl(`/courses/${course.slug}`) : null;

  return (
    <>
      <AdminPageHeader
        title={<Content of={course}>{course.title}</Content>}
        subtitle={t("breadcrumb", { code: course.code })}
        actions={
          <>
            <Badge tone={contentStatusTone[course.status]}>{tc(`status.${course.status}`)}</Badge>
            {preview ? (
              <Button asChild {...outlineButton}>
                <a href={preview}>{t("preview")}</a>
              </Button>
            ) : null}
            <Button type="submit" form="course-form">
              {t("save")}
            </Button>
          </>
        }
      />
      <div className="flex flex-wrap items-start gap-[18px]">
        <div className="flex min-w-0 flex-[999_1_460px] flex-col gap-[18px]">
          <Panel id="structure" title={t("structure")}>
            <Structure course={course.id} modules={course.modules} published={published} />
          </Panel>
          <Panel id="status" title={t("publication")}>
            <p className="text-15 text-muted m-0">{t(`statusText.${course.status}`)}</p>
            <CourseStatus id={course.id} status={course.status} />
          </Panel>
        </div>
        <Panel id="details" title={t("details")} className="box-content min-w-0 flex-[1_1_360px]">
          <CourseForm id="course-form" course={course} />
        </Panel>
      </div>
    </>
  );
}
