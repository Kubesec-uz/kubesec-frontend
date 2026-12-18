import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import { Stagger } from "../motion/stagger";

export type Column<Row> = {
  key: string;
  header: ReactNode;
  /** Defaults to `row[key]`. */
  cell?: (row: Row) => ReactNode;
  align?: "left" | "right";
  /** Visually hide the header text (e.g. the actions column) but keep it for screen readers. */
  hideHeader?: boolean;
  className?: string;
};

/**
 * Table inside a rounded card that scrolls sideways on narrow screens.
 * `admin`: 14px rows, 13/18 padding, header strip on #05070C. Where the table fits (760px and
 * wider), the header strip sticks to the top of the window while the rows scroll under it; a row
 * lights up under the pointer, and stays lit while its menu is open (the row being acted on).
 * `leaderboard`: 15px rows, 14/20 padding, header on the card background.
 * `community`: like leaderboard, but 13px medium header on #0C1018, rows on #11151F, #1C2230 border.
 */
export function DataTable<Row>({
  columns,
  rows,
  rowKey,
  caption,
  variant = "admin",
  minWidth = 640,
  rowClassName,
  rowFlip,
  stagger,
  className,
}: {
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row, index: number) => string;
  /** Read by screen readers; visually hidden. */
  caption: string;
  variant?: "admin" | "leaderboard" | "community";
  minWidth?: number;
  rowClassName?: (row: Row) => string | undefined;
  /** A stable key per row: when the rows change order, a `<FlipGroup>` around slides them. */
  rowFlip?: (row: Row) => string;
  /** The rows rise in one after another (`<Stagger when>`). */
  stagger?: "mount" | "view";
  className?: string;
}) {
  const admin = variant === "admin";
  const pad = admin ? "px-[18px] py-[13px]" : "px-5 py-3.5";
  const body = (
    <tbody>
      {rows.map((row, i) => (
        <tr
          key={rowKey(row, i)}
          data-flip={rowFlip?.(row)}
          className={cn(
            "border-line border-t",
            variant === "community" && "bg-card",
            admin &&
              "duration-fast ease-standard hover:bg-card has-[[aria-expanded=true]]:bg-accent-soft transition-colors",
            rowClassName?.(row),
          )}
        >
          {columns.map((col) => (
            <td
              key={col.key}
              className={cn(pad, col.align === "right" && "text-right", col.className)}
            >
              {col.cell ? col.cell(row) : String((row as Record<string, unknown>)[col.key] ?? "")}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  );
  const region = (
    <div
      className={cn(
        "rounded-card bg-surface relative overflow-x-auto border",
        // Fits: clip instead of scrolling, so the header can stick to the window (a scrolling
        // box would hold it). Every admin table is at most 760px wide.
        admin && "@min-[760px]:overflow-clip",
        variant === "community" ? "border-line" : "border-line-strong",
        className,
      )}
      // Scrollable regions must be reachable by keyboard (axe: scrollable-region-focusable).
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      role="region"
      aria-label={caption}
    >
      <table
        className={cn("w-full border-collapse", variant === "admin" ? "text-14" : "text-15")}
        style={{ minWidth }}
      >
        <caption className="visually-hidden">{caption}</caption>
        <thead>
          <tr
            className={cn(
              "text-subtle text-left",
              variant === "community" ? "text-13" : "text-12 tracking-6",
              variant === "admin" && "bg-code",
            )}
          >
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={cn(
                  pad,
                  admin && "bg-code sticky top-0 z-[1]",
                  variant === "community" ? "font-medium" : "font-semibold",
                  col.align === "right" ? "text-right" : "text-left",
                )}
              >
                {col.hideHeader ? (
                  <span className="visually-hidden">{col.header}</span>
                ) : (
                  col.header
                )}
              </th>
            ))}
          </tr>
        </thead>
        {stagger ? (
          <Stagger asChild when={stagger}>
            {body}
          </Stagger>
        ) : (
          body
        )}
      </table>
    </div>
  );
  // The table's own width decides (a container query), not the window's.
  return admin ? <div className="@container">{region}</div> : region;
}
