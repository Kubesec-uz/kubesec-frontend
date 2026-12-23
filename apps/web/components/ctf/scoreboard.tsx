import type { Schemas } from "@kubesec/api-client";
import { DataTable } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { EmptyResults } from "@/components/empty-results";
import { CONTENT_LANG } from "@/lib/content-lang";
import { useFormat } from "@/lib/format";

/**
 * The event's scoreboard as learners get it: while the board is frozen (and after the end, until
 * the final board is revealed) the API sends it as it was at the freeze, and the notice says so.
 * The rows come from the server on every nudge of the stream (<CtfLive>), so the table changes
 * without a reload.
 */
export function Scoreboard({ board }: { board: Schemas["Scoreboard"] }) {
  const t = useTranslations("ctfEvent.board");
  const tc = useTranslations("common");
  const f = useFormat();
  return (
    <div className="flex flex-col gap-3.5">
      {board.frozen ? (
        <p
          data-testid="ctf-frozen"
          className="border-line-warning bg-warning-soft text-14 text-warning m-0 rounded-lg border px-4 py-3"
        >
          {board.frozenAt ? t("frozenAt", { time: f.dateTime(board.frozenAt) }) : t("frozen")}
        </p>
      ) : null}
      {board.rows.length === 0 ? (
        <EmptyResults title={t("empty")} />
      ) : (
        <DataTable
          variant="leaderboard"
          caption={t("caption")}
          minWidth={520}
          rows={board.rows}
          rowKey={(row) => `${row.rank}:${row.name ?? ""}`}
          rowClassName={(row) => (row.isMe ? "bg-accent-soft" : undefined)}
          columns={[
            {
              key: "rank",
              header: t("cols.rank"),
              cell: (row) => `#${row.rank}`,
              className: "text-14 text-subtle font-mono font-semibold",
            },
            {
              key: "name",
              header: t("cols.name"),
              cell: (row) => (
                <>
                  {row.name ? <span lang={CONTENT_LANG}>{row.name}</span> : tc("anonymous")}
                  {row.isMe ? <span className="text-muted"> · {t("you")}</span> : null}
                </>
              ),
              className: "text-fg",
            },
            {
              key: "solves",
              header: t("cols.solves"),
              cell: (row) =>
                row.firstBloods > 0
                  ? t("solvesFirst", { n: row.solves, first: row.firstBloods })
                  : f.number(row.solves),
              align: "right",
              className: "font-mono",
            },
            {
              key: "last",
              header: t("cols.last"),
              cell: (row) =>
                row.lastSolveAt ? (
                  <time dateTime={row.lastSolveAt}>{f.dateTime(row.lastSolveAt)}</time>
                ) : (
                  tc("noValue")
                ),
              align: "right",
              className: "text-muted font-mono",
            },
            {
              key: "points",
              header: t("cols.points"),
              cell: (row) => f.number(row.points),
              align: "right",
              className: "text-green-light font-mono font-semibold",
            },
          ]}
        />
      )}
    </div>
  );
}
