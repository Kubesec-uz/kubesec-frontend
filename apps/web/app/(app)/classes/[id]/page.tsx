import { formatDate, formatDateTime } from "@kubesec/api-client/format";
import { Button, Card, StatTile, TabLink } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { LearnerHeader } from "@/components/app/learner-header";
import { AnnouncementForm } from "@/components/classes/announcement-form";
import { AssignmentForm } from "@/components/classes/assignment-form";
import { AssignmentList } from "@/components/classes/assignment-list";
import { ClassHero } from "@/components/classes/class-hero";
import { ClassMenu } from "@/components/classes/class-menu";
import { Feed } from "@/components/classes/feed";
import { Gradebook } from "@/components/classes/gradebook";
import { InviteCard } from "@/components/classes/invite-card";
import { LessonList } from "@/components/classes/lesson-row";
import { MembersList } from "@/components/classes/members-list";
import { Roster } from "@/components/classes/roster";
import { load, loadOptional } from "@/lib/api";
import { mergeFeed, upcomingDeadlines } from "@/lib/classroom";
import { catalogCourses } from "@/lib/courses";
import { formatTime } from "@/lib/live";
import { routes } from "@/lib/routes";

type Params = Promise<{ id: string }>;
type Search = Promise<{ tab?: string }>;

const TABS = ["feed", "assignments", "live", "progress", "members"] as const;
type Tab = (typeof TABS)[number];

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const detail = await load((api) => api.GET("/api/v1/classes/{id}", { params: { path: { id } } }));
  return { title: detail.name };
}

/** Classroom.dc.html (student) and TeacherClassroom.dc.html (teacher) — /classes/[id] */
export default async function ClassPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  const { id } = await params;
  const { tab } = await searchParams;
  const detail = await load((api) => api.GET("/api/v1/classes/{id}", { params: { path: { id } } }));
  return detail.role === "student" ? (
    <StudentClass id={id} tab={TABS.find((item) => item === tab) ?? "feed"} />
  ) : (
    <TeacherClass id={id} />
  );
}

async function StudentClass({ id, tab }: { id: string; tab: Tab }) {
  const path = { params: { path: { id } } };
  const [t, detail, assignments, lessons, courses] = await Promise.all([
    getTranslations("classes"),
    load((api) => api.GET("/api/v1/classes/{id}", path)),
    load((api) => api.GET("/api/v1/classes/{id}/assignments", path)),
    load((api) => api.GET("/api/v1/live", { params: { query: { classId: id } } })),
    catalogCourses(),
  ]);
  const slugs = Object.fromEntries(courses.map((course) => [course.id, course.slug]));
  const [feed, members] = await Promise.all([
    tab === "feed"
      ? load((api) =>
          api.GET("/api/v1/classes/{id}/feed", { params: { path: { id }, query: { limit: 30 } } }),
        )
      : null,
    tab === "members" ? load((api) => api.GET("/api/v1/classes/{id}/members", path)) : null,
  ]);
  const onAir = lessons.find(({ state }) => state === "live");
  const deadlines = upcomingDeadlines(assignments).slice(0, 5);
  const plan = [...lessons].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));

  return (
    <>
      <div className="bg-app-hero pb-6">
        <LearnerHeader />
        <div className="pt-6">
          <ClassHero detail={detail} teacher={false} />
        </div>
      </div>
      <nav
        aria-label={t("tabsLabel")}
        className="max-w-page border-line mx-auto box-content flex gap-6 overflow-x-auto border-b px-6"
      >
        {TABS.map((item) => (
          <TabLink key={item} active={item === tab}>
            <Link
              href={routes.classPage(id, item === "feed" ? undefined : item)}
              className="shrink-0"
            >
              {t(`tabs.${item}`)}
            </Link>
          </TabLink>
        ))}
      </nav>
      <main className="max-w-page mx-auto box-content grid grid-cols-1 items-start gap-6 px-6 pt-6 pb-16 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-5">
          {tab === "feed" && onAir ? (
            <Card tone="danger" className="flex flex-wrap items-center justify-between gap-3 p-5">
              <div className="flex flex-col gap-1">
                <span className="text-12 text-danger font-semibold">{t("liveNow")}</span>
                <span className="font-heading text-20 text-fg font-bold">{onAir.title}</span>
                {onAir.description ? (
                  <span className="text-14 text-muted">{onAir.description}</span>
                ) : null}
              </div>
              <Button asChild>
                <Link href={routes.liveLesson(onAir.id)}>{t("joinLive")}</Link>
              </Button>
            </Card>
          ) : null}
          {tab === "feed" && feed ? (
            <Feed
              entries={mergeFeed(
                feed.items,
                lessons.filter(({ id: lessonId }) => lessonId !== onAir?.id),
              )}
            />
          ) : null}
          {tab === "assignments" ? (
            <AssignmentList assignments={assignments} slugs={slugs} />
          ) : null}
          {tab === "live" ? <LessonList lessons={plan} /> : null}
          {tab === "progress" ? (
            <section aria-labelledby="progress-title" className="flex flex-col gap-3.5">
              <h2 id="progress-title" className="font-heading text-20 text-fg m-0 font-bold">
                {t("progress.title")}
              </h2>
              <StatTile label={t("progress.mine")} value={`${detail.myProgressPercent ?? 0}%`} />
              <AssignmentList assignments={assignments} slugs={slugs} />
            </section>
          ) : null}
          {tab === "members" && members ? <MembersList members={members} /> : null}
          <ClassMenu classId={id} mode="leave" />
        </div>
        <aside aria-label={t("side")} className="flex min-w-0 flex-col gap-5">
          <Card tone="surface" asChild className="flex flex-col gap-3 p-5">
            <section aria-labelledby="deadlines-title">
              <h2 id="deadlines-title" className="font-heading text-18 text-fg m-0 font-bold">
                {t("deadlines")}
              </h2>
              {deadlines.length === 0 ? (
                <p className="text-14 text-muted m-0">{t("noDeadlines")}</p>
              ) : (
                <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                  {deadlines.map((assignment) => (
                    <li key={assignment.id} className="text-14 text-body flex flex-col gap-0.5">
                      <span className="text-fg font-medium">
                        {assignment.target.title ?? assignment.target.courseTitle}
                      </span>
                      <span className="text-12 text-muted">
                        {assignment.dueAt
                          ? t("dueOn", { date: formatDate(assignment.dueAt) })
                          : t("noDue")}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </Card>
          {plan.length > 0 ? (
            <Card tone="surface" asChild className="flex flex-col gap-3 p-5">
              <section aria-labelledby="plan-title">
                <h2 id="plan-title" className="font-heading text-18 text-fg m-0 font-bold">
                  {t("plan")}
                </h2>
                <p className="text-12 text-subtle m-0">{t("planCount", { n: plan.length })}</p>
                <ol className="m-0 flex list-none flex-col gap-2 p-0">
                  {plan.map((lesson, i) => (
                    <li key={lesson.id} className="text-14 text-body flex items-baseline gap-2.5">
                      <span className="text-12 text-subtle w-4 shrink-0">{i + 1}</span>
                      <span className="min-w-0 flex-1">{lesson.title}</span>
                      <span className="text-12 text-muted shrink-0">
                        {lesson.state === "live" ? t("now") : formatDate(lesson.startsAt)}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            </Card>
          ) : null}
        </aside>
      </main>
    </>
  );
}

async function TeacherClass({ id }: { id: string }) {
  const path = { params: { path: { id } } };
  const [t, me, detail, gradebook, assignments, members, lessons, courses, attendance] =
    await Promise.all([
      getTranslations("classes"),
      load((api) => api.GET("/api/v1/me")),
      load((api) => api.GET("/api/v1/classes/{id}", path)),
      load((api) => api.GET("/api/v1/classes/{id}/gradebook", path)),
      load((api) => api.GET("/api/v1/classes/{id}/assignments", path)),
      load((api) => api.GET("/api/v1/classes/{id}/members", path)),
      load((api) => api.GET("/api/v1/live", { params: { query: { classId: id } } })),
      catalogCourses(),
      loadOptional((api) =>
        api.GET("/api/v1/live/attendance", { params: { query: { classId: id } } }),
      ),
    ]);
  const { summary } = gradebook;
  // Roles and archiving belong to the owner; an administrator outside the class counts as one.
  const isOwner = detail.role === null || me.id === detail.owner.id;
  const next = lessons
    .filter(({ state }) => state === "scheduled" || state === "live")
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))[0];
  const slugs = Object.fromEntries(courses.map((course) => [course.id, course.slug]));

  return (
    <>
      <div className="bg-app-hero pb-6">
        <LearnerHeader />
        <div className="pt-6">
          <ClassHero detail={detail} teacher />
        </div>
      </div>
      <main className="max-w-page mx-auto box-content flex flex-col gap-7 px-6 pt-6 pb-16">
        <section aria-label={t("teacherPanel")} className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <StatTile label={t("stats.students")} value={summary.students} />
          <StatTile label={t("stats.average")} value={`${summary.averagePercent}%`} />
          <StatTile
            label={t("stats.submitted")}
            value={`${summary.completed}/${summary.expected}`}
          />
          <StatTile
            label={t("stats.attendance")}
            value={attendance?.averagePercent != null ? `${attendance.averagePercent}%` : "—"}
          />
        </section>
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="flex min-w-0 flex-col gap-7">
            <Gradebook classId={id} gradebook={gradebook} />
            <section aria-labelledby="assignments-title" className="flex flex-col gap-3.5">
              <h2 id="assignments-title" className="font-heading text-20 text-fg m-0 font-bold">
                {t("tabs.assignments")}
              </h2>
              <AssignmentList assignments={assignments} slugs={slugs} teacher />
            </section>
            <Roster classId={id} members={members} canChangeRoles={isOwner} />
          </div>
          <aside aria-label={t("side")} className="flex min-w-0 flex-col gap-5">
            <Card tone="surface" asChild className="flex flex-col gap-3 p-5">
              <section aria-labelledby="next-live-title">
                <h2 id="next-live-title" className="font-heading text-18 text-fg m-0 font-bold">
                  {t("nextLive")}
                </h2>
                {next ? (
                  <>
                    <span className="text-16 text-fg font-semibold">{next.title}</span>
                    <span className="text-13 text-muted">
                      {formatDateTime(next.startsAt)} · {t("minutes", { n: next.durationMin })}
                      {next.state === "scheduled" ? ` · ${formatTime(next.startsAt)}` : ""}
                    </span>
                    <div className="flex flex-wrap gap-2.5">
                      {next.mine ? (
                        <Button asChild size="sm">
                          <Link href={routes.studio(next.id)}>{t("openStudio")}</Link>
                        </Button>
                      ) : null}
                      <Button asChild variant="outline" size="sm">
                        <Link href={routes.liveLesson(next.id)}>{t("openLesson")}</Link>
                      </Button>
                    </div>
                  </>
                ) : (
                  <p className="text-14 text-muted m-0">{t("noNextLive")}</p>
                )}
                <Button asChild variant="outline" size="sm" className="self-start">
                  <Link href={`${routes.live}?class=${id}#schedule`}>{t("scheduleLive")}</Link>
                </Button>
              </section>
            </Card>
            <Card tone="surface" asChild className="flex flex-col gap-3 p-5">
              <section aria-labelledby="assign-title">
                <h2 id="assign-title" className="font-heading text-18 text-fg m-0 font-bold">
                  {t("assign.title")}
                </h2>
                <AssignmentForm classId={id} courses={courses} />
              </section>
            </Card>
            <Card tone="surface" asChild className="flex flex-col gap-3 p-5">
              <section aria-labelledby="announce-title">
                <h2 id="announce-title" className="font-heading text-18 text-fg m-0 font-bold">
                  {t("announce.title")}
                </h2>
                <AnnouncementForm classId={id} />
              </section>
            </Card>
            <Card tone="surface" className="p-5">
              <InviteCard classId={id} joinCode={detail.joinCode ?? null} />
            </Card>
            {isOwner ? (
              <ClassMenu classId={id} mode={detail.archivedAt ? "restore" : "archive"} />
            ) : null}
          </aside>
        </div>
      </main>
    </>
  );
}
