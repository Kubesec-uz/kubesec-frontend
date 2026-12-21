"use client";

import type { Schemas } from "@kubesec/api-client";
import {
  DashboardCourseCard,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@kubesec/ui";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { EmptyLink, EmptyResults } from "@/components/empty-results";
import { courseLevel } from "@/lib/catalog";
import { contentLang } from "@/lib/content-lang";
import { routes } from "@/lib/routes";

const SETS = ["active", "done", "saved"] as const;

/**
 * Dashboard "my courses": JARAYONDA / TUGATILGAN / SAQLANGAN switch the course set
 * (Dashboard.dc.html). "Kurslarim" opens the agreed menu, whose items are links.
 */
export function DashboardCourses({
  courses,
}: {
  courses: Record<(typeof SETS)[number], Schemas["DashboardCourse"][]>;
}) {
  const t = useTranslations("dashboard");
  const tc = useTranslations("common");
  const tEmpty = useTranslations("empty");
  const locale = useLocale();

  return (
    <Tabs
      defaultValue="active"
      variant="nav"
      size="sm"
      className="flex min-w-0 flex-[999_1_640px] flex-col gap-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TabsList>
          {SETS.map((set) => (
            <TabsTrigger key={set} value={set}>
              {t(`subTabs.${set}`, { n: courses[set].length })}
            </TabsTrigger>
          ))}
        </TabsList>
        <DropdownMenu>
          <DropdownMenuTrigger>{t("coursesMenu.courses")}</DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild>
              <Link href={routes.learn}>{t("coursesMenu.courses")}</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href={routes.paths}>{t("coursesMenu.paths")}</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href={routes.play}>{t("coursesMenu.labs")}</Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {SETS.map((set) => (
        <TabsContent key={set} value={set}>
          {courses[set].length === 0 ? (
            <EmptyResults
              title={t(`emptyTabs.${set}`)}
              action={<EmptyLink href={routes.courses}>{tEmpty("browseCatalog")}</EmptyLink>}
            />
          ) : null}
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(250px,100%),1fr))] gap-4 p-0">
            {courses[set].map((course) => (
              <li key={course.slug} className="flex">
                <DashboardCourseCard
                  className="flex-1"
                  href={
                    // Saved courses may not be started yet: their page has the enrol button.
                    `${set === "saved" ? routes.courses : routes.learn}/${course.slug}`
                  }
                  title={course.title}
                  contentLang={contentLang(course)}
                  plan={tc(`plans.${course.plan}`).toLocaleUpperCase(locale)}
                  level={courseLevel(course.level)}
                  levelLabel={tc(`levels.${courseLevel(course.level)}`)}
                  author={course.author}
                  progress={course.progress}
                  progressLabel={t("courseProgress")}
                />
              </li>
            ))}
          </ul>
        </TabsContent>
      ))}
      <Link
        href={routes.courses}
        className="text-13 tracking-5 text-fg hover:text-fg self-start font-semibold underline"
      >
        {t("seeAll")}
      </Link>
    </Tabs>
  );
}
