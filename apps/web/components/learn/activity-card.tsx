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
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { formatMonth, type YearMonth } from "@/lib/month";
import { routes } from "@/lib/routes";

/** Dashboard "OYLIK FAOLLIK": one cell per day; the selectors load another month. */
export function ActivityCard({ levels, month }: { levels: ActivityLevel[]; month: YearMonth }) {
  const t = useTranslations("dashboard");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // CLDR month names (messages): the trigger shows the short form ("DEK"), the menu the full one.
  const long = t.raw("months") as string[];
  const short = t.raw("monthsShort") as string[];
  const months = long.map((name, i) => ({ long: name, short: short[i] ?? name }));
  const { year } = month;
  const current = months[month.month - 1]!;
  const thisYear = new Date().getFullYear();
  const years = [...new Set([thisYear - 1, thisYear, year])].sort();

  const show = (next: YearMonth) =>
    startTransition(() =>
      router.replace(`${routes.learn}?month=${formatMonth(next)}`, { scroll: false }),
    );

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
            aria-label={`${t("month")}: ${current.short} (${current.long})`}
          >
            {current.short}
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuRadioGroup
              value={String(month.month)}
              onValueChange={(value) => show({ year, month: Number(value) })}
            >
              {months.map((name, i) => (
                <DropdownMenuRadioItem key={name.long} value={String(i + 1)}>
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
            <DropdownMenuRadioGroup
              value={String(year)}
              onValueChange={(value) => show({ year: Number(value), month: month.month })}
            >
              {years.map((y) => (
                <DropdownMenuRadioItem key={y} value={String(y)}>
                  {y}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <ActivityHeatmap
        // A new month is a new grid: it fades in column by column again.
        key={formatMonth(month)}
        levels={levels}
        label={t("activityAlt", { month: current.long, year: String(year) })}
        className={pending ? "opacity-60" : undefined}
      />
      <p className="text-12 text-subtle m-0">{t("activityHint")}</p>
    </aside>
  );
}
