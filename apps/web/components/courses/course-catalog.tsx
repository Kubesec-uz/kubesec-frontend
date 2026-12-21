"use client";

import type { Schemas } from "@kubesec/api-client";
import {
  CatalogCourseCard,
  CheckboxOption,
  RadioOption,
  RadioOptionGroup,
  SearchInput,
  useFlip,
  type CourseLevel,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useId, useRef, useState, type ReactNode } from "react";
import { EmptyResetButton, EmptyResults } from "@/components/empty-results";
import { coverBackground, courseLevel, tagColor } from "@/lib/catalog";
import { contentLang } from "@/lib/content-lang";
import { useFormat } from "@/lib/format";
import { routes } from "@/lib/routes";

const LEVELS: CourseLevel[] = [1, 2, 3];
const PLANS: Schemas["Plan"][] = ["free", "pro", "team"];

/**
 * The /courses filter column and results grid (Courses.dc.html). "Tarif" is single-select (round
 * boxes), the level is multi-select. The design's career-track and certificate filters are left
 * out: courses have no such data yet (docs/decisions.md).
 */
export function CourseCatalog({
  courses,
  initialQuery = "",
}: {
  courses: Schemas["CourseCard"][];
  initialQuery?: string;
}) {
  const t = useTranslations("courses");
  const tc = useTranslations("common");
  const f = useFormat();
  const [query, setQuery] = useState(initialQuery);
  const [levels, setLevels] = useState<CourseLevel[]>([]);
  const [plan, setPlan] = useState("");

  const needle = query.trim().toLocaleLowerCase("uz");
  const list = courses.filter(
    (course) =>
      (!plan || course.plan === plan) &&
      (levels.length === 0 || levels.includes(courseLevel(course.level))) &&
      (!needle ||
        `${course.title} ${course.code} ${course.description}`
          .toLocaleLowerCase("uz")
          .includes(needle)),
  );

  const clear = () => {
    setQuery("");
    setLevels([]);
    setPlan("");
  };
  // A filter change: the cards that stay slide to their new places, new ones fade in.
  const results = useRef<HTMLElement>(null);
  useFlip(results, [list.map((course) => course.slug).join(" ")]);

  return (
    <div className="max-w-page mx-auto box-content flex flex-wrap items-start gap-7 px-6 pt-2 pb-20">
      <aside className="rounded-card border-line-strong bg-surface box-content flex max-w-[280px] min-w-0 flex-[1_1_240px] flex-col gap-4 border p-[18px]">
        <button
          type="button"
          onClick={clear}
          className="touch-target text-13 text-subtle hover:text-body self-start underline"
        >
          {t("clear")}
        </button>
        <FilterGroup title={t("groups.plan")} radio={{ value: plan, onValueChange: setPlan }}>
          {PLANS.map((id) => (
            <RadioOption key={id} value={id} label={tc(`plans.${id}`)} />
          ))}
        </FilterGroup>
        <FilterGroup title={t("groups.level")}>
          {LEVELS.map((level) => (
            <CheckboxOption
              key={level}
              label={tc(`levels.${level}`)}
              checked={levels.includes(level)}
              onCheckedChange={(on) =>
                setLevels((prev) =>
                  on === true ? [...prev, level] : prev.filter((l) => l !== level),
                )
              }
            />
          ))}
        </FilterGroup>
      </aside>

      <section
        ref={results}
        aria-labelledby="catalog-count"
        className="flex min-w-0 flex-[999_1_620px] flex-col gap-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="catalog-count" className="text-16 text-fg m-0 font-normal">
            {t("count", { n: list.length })}
          </h2>
          <SearchInput
            label={t("search")}
            placeholder={t("search")}
            iconPosition="end"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            wrapperClassName="min-w-[250px] flex-[0_1_370px]"
          />
        </div>
        {list.length > 0 ? (
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(260px,100%),1fr))] gap-[18px] p-0">
            {list.map((course) => (
              <li key={course.slug} data-flip={course.slug} className="flex">
                <CatalogCourseCard
                  className="flex-1"
                  href={`${routes.courses}/${course.slug}`}
                  title={course.title}
                  contentLang={contentLang(course)}
                  code={course.code}
                  tag={tc(`tags.${course.tag}`)}
                  tagColor={tagColor[course.tag]}
                  cover={coverBackground(course.cover)}
                  level={courseLevel(course.level)}
                  levelLabel={tc(`levels.${courseLevel(course.level)}`)}
                  hours={
                    course.videoSeconds
                      ? tc("hours", { n: f.number(f.hours(course.videoSeconds)) })
                      : null
                  }
                  description={course.description}
                  author={course.author}
                  moreLabel={tc("more")}
                />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyResults action={<EmptyResetButton onClick={clear} />} />
        )}
      </section>
    </div>
  );
}

function FilterGroup({
  title,
  radio,
  children,
}: {
  title: string;
  /** Single-select group: rendered as a radiogroup. */
  radio?: { value: string; onValueChange: (value: string) => void };
  children: ReactNode;
}) {
  const id = useId();
  const className = "border-line flex flex-col gap-1 border-b pb-4";
  const heading = (
    <span id={id} className="font-heading text-17 text-fg pb-1.5 font-bold">
      {title}
    </span>
  );
  return radio ? (
    <RadioOptionGroup
      aria-labelledby={id}
      className={className}
      value={radio.value}
      onValueChange={radio.onValueChange}
    >
      {heading}
      {children}
    </RadioOptionGroup>
  ) : (
    <div role="group" aria-labelledby={id} className={className}>
      {heading}
      {children}
    </div>
  );
}
