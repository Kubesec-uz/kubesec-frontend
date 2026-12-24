"use client";

import type { Schemas } from "@kubesec/api-client";
import { formatClock } from "@kubesec/api-client/format";
import {
  LessonListItem,
  ModuleAccordion,
  ModuleItem,
  ProgressBar,
  SegmentedControl,
  SegmentedControlItem,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useState } from "react";
import { contentLang } from "@/lib/content-lang";
import { examHref, learnItemHref, routes } from "@/lib/routes";

/**
 * Lesson.dc.html sidebar: course progress, the time the rest of the course takes (step 21, not on
 * the board), the HAMMASI / FAQAT LABLAR filter and the modules (the module of the open lesson
 * starts expanded).
 */
export function LessonSidebar({
  course,
  current,
  hasExam,
}: {
  course: Schemas["LearnCourse"];
  /** Slug of the open lesson. */
  current: string;
  hasExam: boolean;
}) {
  const t = useTranslations("lesson");
  const tc = useTranslations("common");
  const lang = contentLang(course);
  const [filter, setFilter] = useState("all");
  const items = course.modules.flatMap((module) => module.items);
  const detail = (item: Schemas["LearnItem"]) => {
    if (item.pending) return t("pending");
    if (item.durationSeconds) return formatClock(item.durationSeconds);
    if (item.kind === "quiz") return tc("questions", { n: item.questionCount ?? 0 });
    return item.kind === "lab" ? tc("lab") : tc("text");
  };
  // What is left of the course (the API sums the lessons that are not done, D-245).
  const minutesLeft = Math.ceil(course.remainingSeconds / 60);
  const openModule = course.modules.findIndex((m) => m.items.some((i) => i.slug === current));

  return (
    <aside
      aria-label={t("contents")}
      data-print="hide"
      className="border-line bg-base box-content flex max-w-[360px] min-w-0 flex-[1_1_320px] flex-col border-r"
    >
      <div className="border-line flex flex-col gap-3 border-b px-[22px] py-5">
        <Link href={`${routes.courses}/${course.slug}`} className="text-14 text-body hover:text-fg">
          {t("backToCourse")}
        </Link>
        <span lang={lang} className="font-heading text-19 text-fg font-bold">
          {course.title}
        </span>
        <ProgressBar value={course.progress} label={t("courseProgress")} />
        <div className="text-13 text-muted flex justify-between">
          <span>{t("progressDone", { pct: course.progress })}</span>
          <span>
            {t("lessonsCount", {
              done: items.filter((item) => item.done).length,
              total: items.length,
            })}
          </span>
        </div>
        {minutesLeft > 0 ? (
          <span data-time-left="" className="text-13 text-muted">
            {minutesLeft >= 60
              ? t("timeLeftHours", {
                  hours: Math.floor(minutesLeft / 60),
                  minutes: minutesLeft % 60,
                })
              : t("timeLeftMinutes", { minutes: minutesLeft })}
          </span>
        ) : null}
      </div>
      <div className="border-line flex items-center justify-between gap-3 border-b px-4 py-3">
        <span className="text-13 text-muted">{t("modules", { n: course.modules.length })}</span>
        <SegmentedControl
          variant="warning"
          aria-label={t("filterLabel")}
          value={filter}
          onValueChange={setFilter}
        >
          <SegmentedControlItem value="all">{t("filters.all")}</SegmentedControlItem>
          <SegmentedControlItem value="labs">{t("filters.labs")}</SegmentedControlItem>
        </SegmentedControl>
      </div>
      <ModuleAccordion
        variant="sidebar"
        defaultValue={openModule >= 0 ? String(openModule) : undefined}
        className="px-2 pt-2 pb-6"
      >
        {course.modules.map((module, i) => (
          <ModuleItem
            key={module.id}
            value={String(i)}
            title={<span lang={lang}>{module.title}</span>}
            meta={t("lessons", { n: module.items.length })}
            progress={{ value: module.progress, highlighted: module.started }}
          >
            {module.items
              .filter((item) => filter === "all" || item.kind === "lab")
              .map((item) => (
                <LessonListItem
                  key={item.slug}
                  variant="sidebar"
                  asChild
                  kind={item.kind}
                  title={<span lang={lang}>{item.title}</span>}
                  duration={detail(item)}
                  done={item.done}
                  current={item.slug === current}
                  doneLabel={tc("done")}
                >
                  <Link href={learnItemHref(course.slug, item)} />
                </LessonListItem>
              ))}
          </ModuleItem>
        ))}
      </ModuleAccordion>
      {hasExam ? (
        <Link
          href={examHref(course.slug)}
          className="rounded-input border-line-strong text-15 text-body-alt hover:border-line-stronger hover:text-fg mx-4 mb-6 border p-3 text-center font-semibold"
        >
          {t("exam")}
        </Link>
      ) : null}
    </aside>
  );
}
