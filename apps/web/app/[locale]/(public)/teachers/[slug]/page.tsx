import { Avatar, Badge, Card } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { cache } from "react";
import { PageGlow } from "@/components/page-glow";
import { Link } from "@/i18n/navigation";
import { load } from "@/lib/api";
import { initials } from "@/lib/classroom";
import { CONTENT_LANG } from "@/lib/content-lang";
import { formatters } from "@/lib/format";
import { routes } from "@/lib/routes";
import { photoHref, TEACHER_SLUG } from "@/lib/teach";

type Params = { params: Promise<{ slug: string }> };

/** The page, or the not-found page: the API answers 404 unless the teacher made it public. */
const getTeacher = cache((slug: string) => {
  if (!TEACHER_SLUG.test(slug)) notFound();
  return load((api) => api.GET("/api/v1/teachers/{slug}", { params: { path: { slug } } }));
});

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const [teacher, t] = await Promise.all([
    getTeacher((await params).slug),
    getTranslations("teacherPage"),
  ]);
  // A page that is shown is public and indexable; one that is not public, or that an
  // administrator took down, is the not-found page (which is never indexed).
  return { title: teacher.name, description: t("description", { name: teacher.name }) };
}

/**
 * /teachers/[slug]: a teacher's public page (backend D-259): photo, name, their text in the
 * page's language (Uzbek with a notice when there is none), their published courses and the
 * live lessons anyone may watch. No account is needed. Not designed: the article page's column.
 */
export default async function TeacherPage({ params }: Params) {
  const [teacher, t, f] = await Promise.all([
    getTeacher((await params).slug),
    getTranslations("teacherPage"),
    getLocale().then(formatters),
  ]);
  const photo = photoHref(teacher.photoUrl);
  const heading = "font-heading text-22 text-fg m-0 font-bold";

  return (
    <>
      <PageGlow />
      <main className="mx-auto box-content flex max-w-[760px] flex-col gap-9 px-6 pt-14 pb-20">
        <header className="flex flex-wrap items-center gap-6">
          {photo ? (
            // The teacher's own upload, served by this app; its size is not known here.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photo}
              alt={t("photoAlt", { name: teacher.name })}
              width={96}
              height={96}
              className="border-line-strong size-24 shrink-0 rounded-full border object-cover"
            />
          ) : (
            <Avatar initials={initials(teacher.name)} size={96} />
          )}
          <div className="flex min-w-0 flex-col gap-2">
            <span className="text-13 text-accent font-semibold tracking-wide">{t("eyebrow")}</span>
            <h1
              lang={CONTENT_LANG}
              className="font-heading text-38 text-fg m-0 font-bold wrap-anywhere"
            >
              {teacher.name}
            </h1>
          </div>
        </header>

        <section aria-labelledby="teacher-about" className="flex flex-col gap-3">
          <h2 id="teacher-about" className={heading}>
            {t("about")}
          </h2>
          {teacher.bio ? (
            <>
              {teacher.localeFallback ? (
                <p data-testid="bio-fallback" className="text-14 text-muted m-0">
                  {t("fallback")}
                </p>
              ) : null}
              <p
                lang={teacher.locale}
                data-testid="teacher-bio"
                className="text-17 text-body m-0 leading-[1.7] break-words whitespace-pre-line"
              >
                {teacher.bio}
              </p>
            </>
          ) : (
            <p className="text-15 text-muted m-0">{t("noBio")}</p>
          )}
        </section>

        <section aria-labelledby="teacher-courses" className="flex flex-col gap-3">
          <h2 id="teacher-courses" className={heading}>
            {t("courses")}
          </h2>
          {teacher.courses.length === 0 ? (
            <p className="text-15 text-muted m-0">{t("noCourses")}</p>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
              {teacher.courses.map((course) => (
                <Card key={course.slug} asChild tone="surface" className="p-4">
                  <li>
                    <Link
                      href={`${routes.courses}/${course.slug}`}
                      lang={CONTENT_LANG}
                      className="text-16 text-fg hover:text-accent-hover touch-target font-semibold wrap-anywhere"
                    >
                      {course.title}
                    </Link>
                  </li>
                </Card>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="teacher-live" className="flex flex-col gap-3">
          <h2 id="teacher-live" className={heading}>
            {t("live")}
          </h2>
          {teacher.live.length === 0 ? (
            <p className="text-15 text-muted m-0">{t("noLive")}</p>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
              {teacher.live.map((lesson) => (
                <Card
                  key={lesson.id}
                  asChild
                  tone="surface"
                  className="flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <li>
                    <span className="flex min-w-0 flex-col gap-1">
                      <Link
                        href={routes.liveLesson(lesson.id)}
                        lang={CONTENT_LANG}
                        className="text-16 text-fg hover:text-accent-hover touch-target font-semibold wrap-anywhere"
                      >
                        {lesson.title}
                      </Link>
                      <span className="text-13 text-muted">
                        {f.dateTime(lesson.startsAt)} · {t("minutes", { n: lesson.durationMin })}
                      </span>
                    </span>
                    {lesson.state === "live" ? (
                      <Badge tone="danger" variant="solid" size="sm">
                        {t("onAir")}
                      </Badge>
                    ) : null}
                  </li>
                </Card>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
