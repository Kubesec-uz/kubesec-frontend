import type { Schemas } from "@kubesec/api-client";
import { formatClock } from "@kubesec/api-client/format";
import { Breadcrumb, LessonListItem, ModuleAccordion, ModuleItem } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { cache } from "react";
import { getSessionUser } from "@/auth";
import { EnrollButton } from "@/components/courses/enroll-button";
import { StartBar } from "@/components/courses/start-bar";
import { load, loadOptional } from "@/lib/api";
import { contentLang } from "@/lib/content-lang";
import { formatters } from "@/lib/format";
import { slugParam } from "@/lib/params";
import { enroll } from "@/lib/actions/learning";
import { routes } from "@/lib/routes";

type Params = { params: Promise<{ slug: string }> };

/** Which plans include which: a higher plan includes everything below it. */
const PLAN_RANK: Record<Schemas["Plan"], number> = { free: 0, pro: 1, team: 2 };

/**
 * Whether enrolling will almost surely work, so the page may say so before the API answers:
 * the visitor is signed in and their plan includes the course.
 */
async function canEnrol(course: Schemas["CourseDetail"]) {
  if (!(await getSessionUser())) return false;
  if (course.plan === "free") return true;
  const subscription = await loadOptional((api) => api.GET("/api/v1/me/subscription"));
  return PLAN_RANK[subscription?.plan ?? "free"] >= PLAN_RANK[course.plan];
}

const getCourse = cache((raw: string) => {
  const slug = slugParam(raw);
  return load((api) => api.GET("/api/v1/courses/{slug}", { params: { path: { slug } } }));
});

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  return { title: (await getCourse((await params).slug)).title };
}

/** CourseDetail.dc.html. The design's star rating is left out: courses have no reviews. */
export default async function CourseDetailPage({ params }: Params) {
  const { slug } = await params;
  const [course, exam] = await Promise.all([
    getCourse(slug),
    loadOptional((api) => api.GET("/api/v1/courses/{slug}/exam", { params: { path: { slug } } })),
  ]);
  const t = await getTranslations("courseDetail");
  const tc = await getTranslations("common");
  const f = formatters(await getLocale());
  const lang = contentLang(course);
  const optimistic = await canEnrol(course);
  const { stats } = course;
  const includes = [
    { glyph: "▤", label: t("includes.modules", { n: stats.modules }), shown: true },
    { glyph: "≡", label: t("includes.lessons", { n: stats.lessons }), shown: true },
    { glyph: "✓", label: t("includes.certificate"), shown: course.hasCertificate },
    {
      glyph: "▶",
      label: t("includes.video", { n: f.hours(stats.videoSeconds) }),
      shown: stats.videoSeconds > 0,
    },
    { glyph: ">_", label: t("includes.labs"), shown: stats.labs > 0 },
    { glyph: "?", label: t("includes.quizzes", { n: stats.quizzes }), shown: stats.quizzes > 0 },
    { glyph: "☑", label: t("includes.exam"), shown: exam !== null },
    { glyph: "◎", label: t("includes.community"), shown: true },
  ].filter((item) => item.shown);
  const duration = (lesson: Schemas["LessonOutline"]) =>
    lesson.durationSeconds
      ? formatClock(lesson.durationSeconds)
      : lesson.kind === "quiz"
        ? tc("questions", { n: lesson.questionCount ?? 0 })
        : lesson.kind === "lab"
          ? tc("lab")
          : tc("text");

  return (
    <main className="bg-app-hero">
      <div className="max-w-page mx-auto box-content flex flex-wrap items-start gap-7 px-6 pt-6 pb-16">
        <div className="flex min-w-0 flex-[999_1_620px] flex-col gap-8">
          <Breadcrumb
            label={tc("breadcrumb")}
            items={[
              { label: t("crumb"), href: routes.courses },
              { label: <span lang={lang}>{course.title}</span> },
            ]}
            renderLink={(href, children) => (
              <Link href={href} className="text-muted hover:text-body">
                {children}
              </Link>
            )}
          />

          <header
            id="course-hero"
            lang={lang}
            className="rounded-xxl bg-gradient-course-hero flex flex-col gap-[18px] p-8"
          >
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
            <ul
              lang={lang}
              className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))] gap-x-7 gap-y-4 p-0"
            >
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
                  key={module.id}
                  value={String(i)}
                  title={<span lang={lang}>{module.title}</span>}
                  meta={t("lessons", { count: module.lessons.length })}
                >
                  {module.lessons.map((lesson) => (
                    <LessonListItem
                      key={lesson.id}
                      kind={lesson.kind}
                      title={<span lang={lang}>{lesson.title}</span>}
                      duration={duration(lesson)}
                    />
                  ))}
                </ModuleItem>
              ))}
            </ModuleAccordion>
          </section>

          <section className="border-line flex flex-col gap-3 border-t pt-6">
            <h2 className="font-heading text-28 text-fg m-0 font-bold">{t("descriptionTitle")}</h2>
            <p lang={lang} className="text-16 text-body m-0 leading-[1.7]">
              {course.description}
            </p>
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
          <EnrollButton
            id="course-start"
            action={enroll.bind(null, course.slug)}
            course={{ slug: course.slug, title: course.title }}
            optimistic={optimistic}
          />
          <div aria-hidden="true" className="bg-line h-px" />
          <ul className="m-0 grid list-none grid-cols-2 gap-2.5 p-0">
            {includes.map((item) => (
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
      <StartBar
        label={t("startBar")}
        title={course.title}
        lang={lang}
        watch={{ hero: "course-hero", start: "course-start" }}
      >
        <EnrollButton
          size="lg"
          action={enroll.bind(null, course.slug)}
          course={{ slug: course.slug, title: course.title }}
          optimistic={optimistic}
        />
      </StartBar>
    </main>
  );
}
