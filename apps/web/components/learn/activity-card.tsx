"use client";

import {
  ActivityHeatmap,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  type ActivityLevel,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";

/**
 * Dashboard "OYLIK FAOLLIK". The selectors change the period shown in the label; the grid is the
 * design's mock month until activity data comes from the API.
 */
export function ActivityCard({
  levels,
  years,
  initial,
}: {
  levels: ActivityLevel[];
  years: string[];
  initial: { month: number; year: string };
}) {
  const t = useTranslations("dashboard");
  // CLDR month names (messages): the trigger shows the short form ("DEK"), the menu the full one.
  const long = t.raw("months") as string[];
  const short = t.raw("monthsShort") as string[];
  const months = long.map((name, i) => ({ long: name, short: short[i] ?? name }));
  const [month, setMonth] = useState(initial.month);
  const [year, setYear] = useState(initial.year);

  return (
    <aside
      aria-labelledby="activity-title"
      className="rounded-card border-line-strong bg-surface box-content flex min-w-0 flex-[1_1_300px] flex-col gap-3.5 border p-[18px]"
    >
      <h2 id="activity-title" className="text-12 tracking-8 text-body m-0 font-semibold">
        {t("activityTitle")}
      </h2>
      <div className="flex gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger
            look="chip"
            aria-label={`${t("month")}: ${months[month]!.short} (${months[month]!.long})`}
          >
            {months[month]!.short}
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuRadioGroup
              value={String(month)}
              onValueChange={(value) => setMonth(Number(value))}
            >
              {months.map((name, i) => (
                <DropdownMenuRadioItem key={name.long} value={String(i)}>
                  {name.long}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <DropdownMenu>
          <DropdownMenuTrigger look="chip" aria-label={`${t("year")}: ${year}`}>
            {year}
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuRadioGroup value={year} onValueChange={setYear}>
              {years.map((y) => (
                <DropdownMenuRadioItem key={y} value={y}>
                  {y}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <ActivityHeatmap
        levels={levels}
        label={t("activityAlt", { month: months[month]!.long, year })}
      />
      <p className="text-12 text-subtle m-0">{t("activityHint")}</p>
    </aside>
  );
}
