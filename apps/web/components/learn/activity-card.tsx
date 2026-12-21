"use client";

import { ACTIVITY_LEVEL_CLASS, ACTIVITY_LEVELS, cn, usePlayWhenVisible } from "@kubesec/ui";
import { motion } from "@kubesec/tokens";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useRef, useState, type CSSProperties } from "react";
import { useFormat } from "@/lib/format";
import { HEAT_WEEKS, type HeatCell, type HeatGrid, streakOf } from "@/lib/heatmap";
import { routes } from "@/lib/routes";

/** One column starts 40 ms after the one before: all 13 are in within 0.5 s plus the fade. */
const COLUMN_STEP_MS = Math.round(motion.ms.stagger * (2 / 3));
const CELL = 12;
const GAP = 3;
const PITCH = CELL + GAP;

/**
 * Dashboard "FAOLLIK · 3 OY" (the v2.4 Dashboard board): the days with activity on the right of
 * the title, 13 weeks × 7 days (12 px cells, 3 px gap, the profile's five levels; days after today
 * empty), month names on top ("Okt"), Du/Cho/Ju on the left, the streak ("Seriya") and the
 * Kam→Koʻp legend below, the link to the profile. Weeks start on Monday, so Du, Cho and Ju name the
 * first, third and fifth rows (the board, drawn Sunday-first, puts them one row lower). The columns
 * fade in once; the tooltip follows the pointer over a day.
 */
export function ActivityCard({ grid }: { grid: HeatGrid }) {
  const t = useTranslations("dashboard");
  const names = t.raw("monthsShort") as string[];
  const ref = useRef<HTMLDivElement>(null);
  usePlayWhenVisible(ref);
  const [hover, setHover] = useState<number | null>(null);
  const streak = streakOf(grid.cells);
  const active = grid.cells.filter((cell) => cell !== null && cell.count > 0).length;
  const hovered = hover === null ? null : grid.cells[hover];

  const show = (target: EventTarget) => {
    const index = target instanceof HTMLElement ? target.dataset.cell : undefined;
    setHover(index === undefined ? null : Number(index));
  };

  return (
    <aside
      aria-labelledby="activity-title"
      className="rounded-card border-line-strong bg-surface box-content flex min-w-0 flex-[1_1_300px] flex-col gap-3.5 border p-[18px]"
    >
      <div className="flex items-center justify-between gap-2.5">
        <h2 id="activity-title" className="text-12 tracking-8 text-body m-0 font-semibold">
          {t("activityTitle")}
        </h2>
        <span className="text-12 text-subtle tabular-nums">{t("activeDays", { n: active })}</span>
      </div>
      <div className="flex gap-[3px]">
        <div
          aria-hidden="true"
          className="text-10 text-subtle grid w-[22px] shrink-0 grid-rows-[repeat(7,12px)] items-center gap-[3px] pt-[18px]"
        >
          {["du", "", "cho", "", "ju", "", ""].map((key, row) => (
            <span key={row} className="leading-none">
              {key && t(`weekdays.${key}`)}
            </span>
          ))}
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <MonthNames grid={grid} names={names} />
          <div className="relative">
            <div
              ref={ref}
              role="img"
              aria-label={t("activityAlt", { streak })}
              onPointerOver={(event) => show(event.target)}
              onPointerLeave={() => setHover(null)}
              className="grid grid-flow-col grid-rows-[repeat(7,12px)] gap-[3px]"
              style={{ gridAutoColumns: `${CELL}px` }}
            >
              {grid.cells.map((cell, i) => (
                <span
                  key={i}
                  data-cell={cell ? i : undefined}
                  // Days after today are drawn empty, so the grid is always 13 × 7 (the board).
                  className={cn(
                    "motion-fade rounded-[3px]",
                    ACTIVITY_LEVEL_CLASS[cell?.level ?? 0],
                  )}
                  style={
                    {
                      "--ks-delay": `${Math.floor(i / 7) * COLUMN_STEP_MS}ms`,
                    } as CSSProperties
                  }
                />
              ))}
            </div>
            {hovered && hover !== null ? <Tip cell={hovered} index={hover} /> : null}
          </div>
        </div>
      </div>
      <div className="text-11 text-subtle flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
        <span>
          {t.rich("streak", {
            n: streak,
            b: (chunks) => <b className="text-fg font-semibold">{chunks}</b>,
          })}
        </span>
        <span className="flex items-center gap-1" aria-hidden="true">
          {t("less")}
          {ACTIVITY_LEVELS.map((level) => (
            <span
              key={level}
              className={cn("size-2.5 rounded-[2px]", ACTIVITY_LEVEL_CLASS[level])}
            />
          ))}
          {t("more")}
        </span>
      </div>
      <Link href={routes.profile} className="text-12 text-accent w-fit font-semibold">
        {t("fullYear")}
      </Link>
    </aside>
  );
}

function MonthNames({ grid, names }: { grid: HeatGrid; names: string[] }) {
  return (
    <div
      aria-hidden="true"
      className="text-10 text-subtle relative h-3 leading-none"
      style={{ width: HEAT_WEEKS * PITCH - GAP }}
    >
      {grid.months.map(({ column, month }) => (
        <span key={column} className="absolute top-0" style={{ left: column * PITCH }}>
          {names[month - 1]}
        </span>
      ))}
    </div>
  );
}

/** "[N] ta faollik · [SANA]", above the day (flush left or right near the edges). */
function Tip({ cell, index }: { cell: HeatCell; index: number }) {
  const t = useTranslations("dashboard");
  const f = useFormat();
  const column = Math.floor(index / 7);
  const row = index % 7;
  const align =
    column < 4
      ? "translate-x-0"
      : column > HEAT_WEEKS - 5
        ? "-translate-x-full"
        : "-translate-x-1/2";
  return (
    <div
      role="tooltip"
      className={cn(
        "text-12 text-fg border-line-strong bg-card pointer-events-none absolute z-10 rounded-md border px-2.5 py-1.5 whitespace-nowrap",
        align,
      )}
      style={{
        left:
          column < 4
            ? column * PITCH
            : column > HEAT_WEEKS - 5
              ? column * PITCH + CELL
              : column * PITCH + CELL / 2,
        top: row * PITCH - 36,
      }}
    >
      {t("tip", { n: cell.count, date: f.date(`${cell.date}T12:00:00+05:00`) })}
    </div>
  );
}
