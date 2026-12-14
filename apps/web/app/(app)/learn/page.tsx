import {
  BookIcon,
  Button,
  Card,
  CertificateIcon,
  IconStat,
  ProgressBar,
  RecommendationCard,
  TabLink,
  Tag,
  TerminalIcon,
  VideoIcon,
} from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { LearnerHeader } from "@/components/app/learner-header";
import { ActivityCard } from "@/components/learn/activity-card";
import { DashboardCourses } from "@/components/learn/dashboard-courses";
import { getLearner } from "@/lib/learner";
import {
  activityDefault,
  activityYears,
  dashboardCourses,
  dashboardMonthActivity,
  dashboardRecommendations,
  dashboardStats,
  getLearnCourse,
  nextLesson,
} from "@/lib/mock/learn";
import { routes } from "@/lib/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("learner");
  return { title: t("metaTitle") };
}

const STAT_ICONS = {
  video: VideoIcon,
  terminal: TerminalIcon,
  certificate: CertificateIcon,
  book: BookIcon,
};

const nextLessonHref = `${routes.learn}/${nextLesson.course}/${nextLesson.lesson}`;

/**
 * Course cards open the lesson player for courses with lesson data, and the catalog page
 * otherwise (only Pod Security Standards is drawn in the player).
 */
function courseHref(slug: string) {
  return getLearnCourse(slug) ? nextLessonHref : `${routes.courses}/${slug}`;
}

/** Dashboard.dc.html — /learn */
export default async function DashboardPage() {
  const [learner, t, tc] = await Promise.all([
    getLearner(),
    getTranslations("dashboard"),
    getTranslations("common"),
  ]);
  const hrefs = Object.fromEntries(
    Object.values(dashboardCourses)
      .flat()
      .map((course) => [course.slug, courseHref(course.slug)]),
  );

  return (
    <>
      <div className="bg-app-hero">
        <LearnerHeader />
        <section
          aria-labelledby="welcome-title"
          className="max-w-page mx-auto box-content flex flex-col gap-6 px-6 pt-6 pb-10"
        >
          <div className="flex flex-col gap-1.5">
            <h1 id="welcome-title" className="font-heading text-34 text-fg m-0 font-bold">
              {t("welcome", { name: learner.name })}
            </h1>
            <p className="text-16 text-muted m-0">{t("subtitle")}</p>
          </div>
          <div className="flex flex-wrap gap-5">
            <Card
              tone="panel"
              radius="xl"
              asChild
              className="box-content flex min-w-0 flex-[999_1_560px] flex-col overflow-hidden"
            >
              <section aria-labelledby="continue-title">
                <div className="flex flex-col gap-3.5 p-6">
                  <Tag variant="outline" size="md" className="self-start">
                    {t("courseTag")}
                  </Tag>
                  <h2 id="continue-title" className="font-heading text-24 text-fg m-0 font-bold">
                    {getLearnCourse(nextLesson.course)?.title}
                  </h2>
                  <span className="text-12 tracking-8 text-subtle font-semibold">{t("next")}</span>
                  <div className="flex flex-wrap items-center gap-3.5">
                    <div className="border-line-accent bg-accent-soft box-content flex min-w-0 flex-[1_1_360px] items-center justify-between gap-3 rounded-md border px-4 py-3.5">
                      <span className="text-15 text-fg flex items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className="bg-card text-12 text-accent flex size-7 shrink-0 items-center justify-center rounded-full"
                        >
                          ▶
                        </span>
                        {nextLesson.title}
                      </span>
                      <span className="text-12 tracking-5 text-subtle">{nextLesson.module}</span>
                    </div>
                    <Button asChild variant="light" className="px-[25px] py-[13px]">
                      <Link href={nextLessonHref}>{t("continue")}</Link>
                    </Button>
                  </div>
                </div>
                <ProgressBar
                  value={getLearnCourse(nextLesson.course)?.progress ?? 0}
                  fill="gradient"
                  shape="flush"
                  label={t("courseProgress")}
                />
              </section>
            </Card>
            <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-3">
              <Card
                tone="panel"
                radius="xl"
                asChild
                className="box-content flex flex-col gap-4 p-5"
              >
                <section aria-labelledby="stats-title">
                  <h2 id="stats-title" className="text-12 tracking-8 text-body m-0 font-semibold">
                    {t("statsTitle")}
                  </h2>
                  <div className="grid grid-cols-2 gap-4">
                    {dashboardStats.map((stat) => {
                      const Icon = STAT_ICONS[stat.icon];
                      return (
                        <IconStat
                          key={stat.label}
                          icon={<Icon />}
                          value={stat.value}
                          label={stat.label}
                        />
                      );
                    })}
                  </div>
                </section>
              </Card>
              <Card tone="panel" radius="lg" asChild>
                <Link
                  href={nextLessonHref}
                  className="text-fg hover:text-fg flex items-center justify-between px-[18px] py-3.5"
                >
                  <span className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="bg-accent-soft text-accent rounded-input flex size-[34px] shrink-0 items-center justify-center"
                    >
                      ✦
                    </span>
                    <span className="flex flex-col">
                      <span className="text-15 font-semibold">
                        {t("aiTitle")} <span className="text-accent">{t("aiAccent")}</span>
                      </span>
                      <span className="text-12 text-subtle">{t("aiText")}</span>
                    </span>
                  </span>
                  <span aria-hidden="true" className="text-subtle">
                    ↗
                  </span>
                </Link>
              </Card>
            </div>
          </div>
        </section>
      </div>

      <nav aria-label={t("mainTabsLabel")} className="border-line bg-base border-y">
        <div className="max-w-page mx-auto box-content flex justify-center gap-10 px-6 max-md:justify-start max-md:gap-6 max-md:overflow-x-auto">
          <TabLink active>
            <Link href={routes.learn} className="shrink-0">
              {t("mainTabs.mine")}
            </Link>
          </TabLink>
          <TabLink>
            <Link href={routes.courses} className="shrink-0">
              {t("mainTabs.all")}
            </Link>
          </TabLink>
          <TabLink>
            <Link href={routes.paths} className="shrink-0">
              {t("mainTabs.paths")}
            </Link>
          </TabLink>
        </div>
      </nav>

      <main className="max-w-page mx-auto box-content flex flex-col gap-8 px-6 pt-7 pb-16">
        <div className="flex flex-wrap items-start gap-6">
          <DashboardCourses courses={dashboardCourses} hrefs={hrefs} />
          <ActivityCard
            levels={dashboardMonthActivity}
            years={activityYears}
            initial={activityDefault}
          />
        </div>
        <Card radius="xl" asChild className="box-content flex flex-col gap-4 p-[22px]">
          <section aria-labelledby="recs-title">
            <h2 id="recs-title" className="font-heading text-20 text-fg m-0 font-bold">
              {t("recsTitle")}
            </h2>
            <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(240px,100%),1fr))] gap-3.5 p-0">
              {dashboardRecommendations.map((rec) => (
                <li key={rec.title} className="flex">
                  <RecommendationCard
                    className="flex-1"
                    href={rec.slug ? `${routes.courses}/${rec.slug}` : routes.courses}
                    kind={rec.kind}
                    title={rec.title}
                    level={rec.level}
                    levelLabel={tc(`levels.${rec.level}`)}
                  />
                </li>
              ))}
            </ul>
          </section>
        </Card>
      </main>
    </>
  );
}
