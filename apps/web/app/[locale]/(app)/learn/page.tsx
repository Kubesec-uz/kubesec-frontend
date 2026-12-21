import {
  BookIcon,
  Button,
  Card,
  CertificateIcon,
  cn,
  IconStat,
  ProgressBar,
  RecommendationCard,
  Stagger,
  TabLink,
  Tag,
  TerminalIcon,
  VideoIcon,
} from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { LearnerHeader } from "@/components/app/learner-header";
import { ActivityCard } from "@/components/learn/activity-card";
import { DashboardCourses } from "@/components/learn/dashboard-courses";
import { DashboardSkeleton, Loading } from "@/components/skeletons";
import { getLearner } from "@/lib/learner";
import { load } from "@/lib/api";
import { courseLevel } from "@/lib/catalog";
import { contentLang } from "@/lib/content-lang";
import { formatters } from "@/lib/format";
import { mocksEnabled } from "@/lib/mocks";
import { recentActivity } from "@/lib/activity";
import { routes } from "@/lib/routes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("learner");
  return { title: t("metaTitle") };
}

/** Dashboard.dc.html — /learn (the activity card is the 3-month grid, see docs/decisions.md). */
export default function DashboardPage() {
  return (
    <Loading fallback={<DashboardSkeleton />}>
      <Dashboard />
    </Loading>
  );
}

async function Dashboard() {
  const [learner, learning, recommendations, grid, t, tc, f] = await Promise.all([
    getLearner(),
    load((api) => api.GET("/api/v1/me/learning")),
    load((api) => api.GET("/api/v1/me/recommendations")),
    recentActivity(new Date()),
    getTranslations("dashboard"),
    getTranslations("common"),
    getLocale().then(formatters),
  ]);
  const { next, stats } = learning;
  const nextCourse = learning.active.find((course) => course.slug === next?.courseSlug);
  const tiles = [
    {
      key: "video",
      icon: <VideoIcon />,
      value: tc("hours", { n: f.hours(stats.videoSeconds) }),
    },
    {
      key: "lab",
      icon: <TerminalIcon />,
      value: tc("hours", { n: f.hours(stats.labSeconds) }),
    },
    { key: "certificates", icon: <CertificateIcon />, value: f.number(stats.certificates) },
    { key: "courses", icon: <BookIcon />, value: f.number(stats.courses) },
  ] as const;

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
              className={cn(
                "box-content flex min-w-0 flex-[999_1_560px] flex-col overflow-hidden",
                next && "motion-sheen",
              )}
            >
              <section aria-labelledby="continue-title">
                {next ? (
                  <>
                    <div className="flex flex-col gap-3.5 p-6">
                      <Tag variant="outline" size="md" className="self-start">
                        {t("courseTag")}
                      </Tag>
                      <h2
                        id="continue-title"
                        lang={contentLang(nextCourse ?? next)}
                        className="font-heading text-24 text-fg m-0 font-bold"
                      >
                        {nextCourse?.title ?? next.title}
                      </h2>
                      <span className="text-12 tracking-8 text-subtle font-semibold">
                        {t("next")}
                      </span>
                      <div className="flex flex-wrap items-center gap-3.5">
                        <div className="border-line-accent bg-accent-soft box-content flex min-w-0 flex-[1_1_360px] items-center justify-between gap-3 rounded-md border px-4 py-3.5">
                          <span className="text-15 text-fg flex items-center gap-2.5">
                            <span
                              aria-hidden="true"
                              className="bg-card text-12 text-accent flex size-7 shrink-0 items-center justify-center rounded-full"
                            >
                              ▶
                            </span>
                            <span lang={contentLang(next)}>{next.title}</span>
                          </span>
                          <span lang={contentLang(next)} className="text-12 tracking-5 text-subtle">
                            {next.moduleTitle}
                          </span>
                        </div>
                        <Button asChild variant="light" className="px-[25px] py-[13px]">
                          <Link href={`${routes.learn}/${next.courseSlug}/${next.lessonSlug}`}>
                            {t("continue")}
                          </Link>
                        </Button>
                      </div>
                    </div>
                    <ProgressBar
                      value={nextCourse?.progress ?? 0}
                      fill="gradient"
                      shape="flush"
                      label={t("courseProgress")}
                    />
                  </>
                ) : (
                  <div className="flex flex-col items-start gap-3.5 p-6">
                    <h2 id="continue-title" className="font-heading text-24 text-fg m-0 font-bold">
                      {t("startTitle")}
                    </h2>
                    <p className="text-15 text-muted m-0 leading-[1.6]">{t("startText")}</p>
                    <Button asChild variant="light" className="px-[25px] py-[13px]">
                      <Link href={routes.courses}>{t("startCta")}</Link>
                    </Button>
                  </div>
                )}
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
                  <Stagger className="grid grid-cols-2 gap-4">
                    {tiles.map(({ key, icon, value }) => (
                      <IconStat key={key} icon={icon} value={value} label={t(`stats.${key}`)} />
                    ))}
                  </Stagger>
                </section>
              </Card>
              {/* The assistant has no API: a sample, like the screens in lib/mocks.ts. */}
              {mocksEnabled ? (
                <Card tone="panel" radius="lg" asChild>
                  <Link
                    href={routes.learn}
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
              ) : null}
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
          <DashboardCourses courses={learning} />
          <ActivityCard grid={grid} />
        </div>
        {recommendations.length > 0 ? (
          <Card radius="xl" asChild className="box-content flex flex-col gap-4 p-[22px]">
            <section aria-labelledby="recs-title">
              <h2 id="recs-title" className="font-heading text-20 text-fg m-0 font-bold">
                {t("recsTitle")}
              </h2>
              <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(240px,100%),1fr))] gap-3.5 p-0">
                {recommendations.map((rec) => (
                  <li key={`${rec.kind}:${rec.slug ?? rec.title}`} className="flex">
                    <RecommendationCard
                      className="flex-1"
                      href={
                        rec.kind === "course" && rec.slug
                          ? `${routes.courses}/${rec.slug}`
                          : routes.courses
                      }
                      kind={t(`recKinds.${rec.kind}`)}
                      title={rec.title}
                      contentLang={contentLang(rec)}
                      level={courseLevel(rec.level)}
                      levelLabel={tc(`levels.${courseLevel(rec.level)}`)}
                    />
                  </li>
                ))}
              </ul>
            </section>
          </Card>
        ) : null}
      </main>
    </>
  );
}
