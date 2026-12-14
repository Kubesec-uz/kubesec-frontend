import { Breadcrumb, LessonListItem, ModuleAccordion, ModuleItem } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { courseDetails, getCourseDetail } from "@/lib/mock/course-detail";
import { routes } from "@/lib/navigation";

type Params = { params: Promise<{ slug: string }> };

/** Lesson the design's "Kursga yozilish" opens (Lesson.dc.html, Phase 3 route). */
const FIRST_LESSON = "privileged-baseline-restricted";

export function generateStaticParams() {
  return courseDetails.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const course = getCourseDetail((await params).slug);
  return course ? { title: course.title } : {};
}

/** CourseDetail.dc.html — only POD-210 is designed; other slugs are a 404 for now. */
export default async function CourseDetailPage({ params }: Params) {
  const course = getCourseDetail((await params).slug);
  if (!course) notFound();
  const t = await getTranslations("courseDetail");
  const tc = await getTranslations("common");

  return (
    <main className="bg-app-hero">
      <div className="max-w-page mx-auto box-content flex flex-wrap items-start gap-7 px-6 pt-6 pb-16">
        <div className="flex min-w-0 flex-[999_1_620px] flex-col gap-8">
          <Breadcrumb
            label={tc("breadcrumb")}
            items={[{ label: t("crumb"), href: routes.courses }, { label: course.title }]}
            renderLink={(href, children) => (
              <Link href={href} className="text-muted hover:text-body">
                {children}
              </Link>
            )}
          />

          <header className="rounded-xxl bg-gradient-course-hero flex flex-col gap-[18px] p-8">
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
              {course.topics.map((topic) => (
                <li
                  key={topic}
                  className="bg-overlay-hero-chip text-12 rounded-sm px-2.5 py-1.5 text-white"
                >
                  {topic}
                </li>
              ))}
            </ul>
            <h1 className="font-heading text-44 m-0 max-w-[560px] leading-[1.1] font-bold text-white">
              {course.title}
            </h1>
            <p className="text-16 text-accent-pale m-0 max-w-[560px] leading-[1.6]">
              {course.summary}
            </p>
            <p className="text-15 m-0 text-white">
              <b>{t("ratingLabel")}</b>{" "}
              <span aria-hidden="true" className="text-warning">
                ★★★★★
              </span>{" "}
              {t("reviews")}
            </p>
            <ul className="m-0 flex list-none flex-wrap gap-6 p-0 pt-1.5">
              {course.authors.map((author, i) => (
                <li key={i} className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="bg-overlay-hero-avatar size-11 rounded-full"
                  />
                  <span className="flex flex-col">
                    <span className="text-15 font-semibold text-white">{author.name}</span>
                    <span className="text-13 text-accent-pale">{author.role}</span>
                  </span>
                </li>
              ))}
            </ul>
          </header>

          <section className="flex flex-col gap-[18px]">
            <h2 className="font-heading text-28 text-fg m-0 font-bold">{t("outcomesTitle")}</h2>
            <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))] gap-x-7 gap-y-4 p-0">
              {course.outcomes.map((outcome) => (
                <li key={outcome} className="text-15 text-body-alt flex gap-3 leading-[1.5]">
                  <span
                    aria-hidden="true"
                    className="bg-accent text-11 flex size-5 flex-none items-center justify-center rounded-full text-base font-bold"
                  >
                    ✓
                  </span>
                  {outcome}
                </li>
              ))}
            </ul>
          </section>

          <section className="border-line flex flex-col gap-3.5 border-t pt-6">
            <h2 className="font-heading text-28 text-fg m-0 font-bold">{t("syllabusTitle")}</h2>
            <ModuleAccordion defaultValue="0">
              {course.modules.map((module, i) => (
                <ModuleItem
                  key={module.title}
                  value={String(i)}
                  title={module.title}
                  meta={t("lessons", { count: module.lessons.length })}
                >
                  {module.lessons.map((lesson) => (
                    <LessonListItem
                      key={lesson.title}
                      kind={lesson.kind}
                      title={lesson.title}
                      duration={lesson.duration}
                    />
                  ))}
                </ModuleItem>
              ))}
            </ModuleAccordion>
          </section>

          <section className="border-line flex flex-col gap-3 border-t pt-6">
            <h2 className="font-heading text-28 text-fg m-0 font-bold">{t("descriptionTitle")}</h2>
            <p className="text-16 text-body m-0 leading-[1.7]">{course.description}</p>
          </section>
        </div>

        <aside className="rounded-card-large border-line-strong bg-surface box-content flex max-w-[400px] min-w-0 flex-[1_1_340px] flex-col gap-3.5 border p-3.5">
          <div
            aria-hidden="true"
            className="bg-gradient-course-preview flex aspect-[16/10] items-center justify-center rounded-lg"
          >
            <span className="bg-overlay-play-button text-18 flex size-14 items-center justify-center rounded-full text-base">
              ▶
            </span>
          </div>
          <Link
            href={`${routes.learn}/${course.slug}/${FIRST_LESSON}`}
            className="rounded-pill bg-gradient-cta text-16 p-[15px] text-center text-base font-semibold hover:text-base hover:brightness-110"
          >
            {t("enroll")}
          </Link>
          <div aria-hidden="true" className="bg-line h-px" />
          <ul className="m-0 grid list-none grid-cols-2 gap-2.5 p-0">
            {course.includes.map((item) => (
              <li
                key={item.label}
                className="rounded-input bg-card text-14 text-body-alt flex items-center gap-2.5 p-3.5"
              >
                <span aria-hidden="true" className="text-subtle">
                  {item.glyph}
                </span>
                {item.label}
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </main>
  );
}
