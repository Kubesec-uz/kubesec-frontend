"use client";

import type { Schemas } from "@kubesec/api-client";
import {
  Button,
  DataTable,
  SearchInput,
  SegmentedControl,
  SegmentedControlItem,
  type Column,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { EmptyResetButton, EmptyResults } from "@/components/empty-results";
import { StatusBadge } from "@/components/classes/status-badge";
import { Link } from "@/i18n/navigation";
import { filterGradebook, type GradeFilter } from "@/lib/classroom";
import { CONTENT_LANG } from "@/lib/content-lang";
import { useFormat } from "@/lib/format";
import { routes } from "@/lib/routes";

/** "Baholar jurnali": the students × assignments grid, with search, filters and the CSV file. */
export function Gradebook({
  classId,
  gradebook,
}: {
  classId: string;
  gradebook: Schemas["Gradebook"];
}) {
  const t = useTranslations("classes.gradebook");
  const f = useFormat();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<GradeFilter>("all");
  const rows = useMemo(
    () => filterGradebook(gradebook.rows, query, filter),
    [gradebook.rows, query, filter],
  );
  const columns: Column<Schemas["GradebookRow"]>[] = [
    {
      key: "name",
      header: t("student"),
      // The student's own page: their lessons, labs and scores (step 21).
      cell: (row) => (
        <Link
          href={routes.classStudent(classId, row.userId)}
          aria-label={t("studentProgress", { name: row.name ?? "—" })}
          className="text-fg hover:text-accent-hover touch-target underline underline-offset-2"
        >
          {row.name ? <span lang={CONTENT_LANG}>{row.name}</span> : "—"}
        </Link>
      ),
    },
    ...gradebook.columns.map((column): Column<Schemas["GradebookRow"]> => ({
      key: column.assignmentId,
      header: (
        <span className="flex flex-col gap-0.5">
          <span lang={CONTENT_LANG}>{column.target.title ?? column.target.courseTitle}</span>
          {column.dueAt ? (
            <span className="text-11 text-subtle font-normal normal-case">
              {f.date(column.dueAt)}
            </span>
          ) : null}
        </span>
      ),
      cell: (row) => {
        const cell = row.cells.find(({ assignmentId }) => assignmentId === column.assignmentId);
        return cell ? <StatusBadge status={cell.status} /> : "—";
      },
    })),
    {
      key: "progress",
      header: t("progress"),
      align: "right",
      cell: (row) => f.percent(row.progressPercent),
    },
  ];

  return (
    <section className="flex min-w-0 flex-col gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-20 text-fg m-0 font-bold">{t("title")}</h2>
        <Button asChild variant="outline" size="compact">
          <a href={routes.gradebookCsv(classId)} download>
            {t("export")}
          </a>
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <SearchInput
          label={t("search")}
          placeholder={t("search")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          wrapperClassName="min-w-0 flex-1 basis-56"
        />
        <SegmentedControl
          aria-label={t("filters")}
          variant="light"
          value={filter}
          onValueChange={(value) => setFilter(value as GradeFilter)}
        >
          {(["all", "late", "missing"] as const).map((key) => (
            <SegmentedControlItem key={key} value={key}>
              {t(`filter.${key}`)}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </div>
      {rows.length > 0 ? (
        <DataTable
          caption={t("title")}
          columns={columns}
          rows={rows}
          rowKey={(row) => row.userId}
          minWidth={560 + gradebook.columns.length * 120}
        />
      ) : (
        <EmptyResults
          action={
            query || filter !== "all" ? (
              <EmptyResetButton
                onClick={() => {
                  setQuery("");
                  setFilter("all");
                }}
              />
            ) : undefined
          }
        />
      )}
    </section>
  );
}
