"use client";

import {
  CatalogCourseCard,
  CheckboxOption,
  RadioOption,
  RadioOptionGroup,
  SearchInput,
  type CourseLevel,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useId, useState, type ReactNode } from "react";
import { EmptyResults } from "@/components/empty-results";
import { catalogCourses, catalogFilters, tagColor } from "@/lib/mock/courses";
import { routes } from "@/lib/navigation";

const LEVELS: CourseLevel[] = [1, 2, 3];

const CHECKBOX_GROUPS = (Object.keys(catalogFilters) as (keyof typeof catalogFilters)[]).filter(
  (group) => group !== "plan",
);

/**
 * The /courses filter column and results grid (Courses.dc.html).
 * Level and search narrow the list. Plan, track and certificate have no per-course data in
 * the design, so those boxes toggle but do not filter until the API provides it. "Tarif" is
 * single-select (round boxes); the other groups are multi-select.
 */
export function CourseCatalog({ initialQuery = "" }: { initialQuery?: string }) {
  const t = useTranslations("courses");
  const tc = useTranslations("common");
  const tEmpty = useTranslations("empty");
  const [query, setQuery] = useState(initialQuery);
  const [levels, setLevels] = useState<CourseLevel[]>([]);
  const [plan, setPlan] = useState("");
  const [toggles, setToggles] = useState<Record<string, boolean>>({});

  const needle = query.trim().toLocaleLowerCase("uz");
  const list = catalogCourses.filter(
    (course) =>
      (levels.length === 0 || levels.includes(course.level)) &&
      (!needle ||
        `${course.title} ${course.code} ${course.description}`
          .toLocaleLowerCase("uz")
          .includes(needle)),
  );

  const clear = () => {
    setQuery("");
    setLevels([]);
    setPlan("");
    setToggles({});
  };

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
          {catalogFilters.plan.map((label) => (
            <RadioOption key={label} value={label} label={label} />
          ))}
        </FilterGroup>
        {CHECKBOX_GROUPS.map((group) => (
          <FilterGroup key={group} title={t(`groups.${group}`)}>
            {catalogFilters[group].map((label) => {
              const key = `${group}:${label}`;
              return (
                <CheckboxOption
                  key={key}
                  label={label}
                  checked={Boolean(toggles[key])}
                  onCheckedChange={(on) => setToggles((prev) => ({ ...prev, [key]: on === true }))}
                />
              );
            })}
          </FilterGroup>
        ))}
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
        aria-labelledby="catalog-count"
        className="flex min-w-0 flex-[999_1_620px] flex-col gap-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="catalog-count" className="text-16 text-fg m-0 font-normal">
            {t("count")}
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
              <li key={course.slug} className="flex">
                <CatalogCourseCard
                  className="flex-1"
                  href={`${routes.courses}/${course.slug}`}
                  title={course.title}
                  code={course.code}
                  tag={course.tag}
                  tagColor={tagColor[course.tag]}
                  cover={course.cover}
                  level={course.level}
                  levelLabel={tc(`levels.${course.level}`)}
                  hours={tc("hours")}
                  description={course.description}
                  author={t("author")}
                  moreLabel={tc("more")}
                />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyResults
            action={
              <button
                type="button"
                onClick={clear}
                className="touch-target text-14 text-accent hover:text-accent-hover underline"
              >
                {tEmpty("reset")}
              </button>
            }
          />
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
