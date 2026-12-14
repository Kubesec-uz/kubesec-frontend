"use client";

import {
  LessonListItem,
  ModuleAccordion,
  ModuleItem,
  ProgressBar,
  SegmentedControl,
  SegmentedControlItem,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useState } from "react";
import type { LearnCourse } from "@/lib/mock/learn";
import { learnItemHref, routes } from "@/lib/navigation";

/**
 * Lesson.dc.html sidebar: course progress, the HAMMASI / FAQAT LABLAR filter and the modules
 * (the module of the open lesson starts expanded).
 */
export function LessonSidebar({ course, current }: { course: LearnCourse; current: string }) {
  const t = useTranslations("lesson");
  const tc = useTranslations("common");
  const [filter, setFilter] = useState("all");
  const openModule = course.modules.findIndex((m) => m.items.some((i) => i.slug === current));

  return (
    <aside
      aria-label={t("contents")}
      className="border-line bg-base box-content flex max-w-[360px] min-w-0 flex-[1_1_320px] flex-col border-r"
    >
      <div className="border-line flex flex-col gap-3 border-b px-[22px] py-5">
        <Link href={`${routes.courses}/${course.slug}`} className="text-14 text-body hover:text-fg">
          {t("backToCourse")}
        </Link>
        <span className="font-heading text-19 text-fg font-bold">{course.title}</span>
        <ProgressBar value={course.progress} label={t("courseProgress")} />
        <div className="text-13 text-muted flex justify-between">
          <span>{t("progressDone", { pct: course.progress })}</span>
          <span>{t("lessonsCount")}</span>
        </div>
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
            key={module.title}
            value={String(i)}
            title={module.title}
            meta={t("lessons", { n: module.items.length })}
            progress={{ value: module.progress, highlighted: module.highlighted }}
          >
            {module.items
              .filter((item) => filter === "all" || item.kind === "lab")
              .map((item) => (
                <LessonListItem
                  key={item.slug}
                  variant="sidebar"
                  asChild
                  kind={item.kind}
                  title={item.title}
                  duration={item.duration}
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
    </aside>
  );
}
