import type { Schemas } from "@kubesec/api-client";
import { Badge, Button, DataTable, type Column } from "@kubesec/ui";
import { getLocale, getTranslations } from "next-intl/server";
import { Panel } from "@/components/teach/panel";
import { Link } from "@/i18n/navigation";
import { CONTENT_LANG } from "@/lib/content-lang";
import { formatters } from "@/lib/format";
import { stateTone, visualEditor, type TextState } from "@/lib/teach";

type Visual = Schemas["VisualSummary"];

/** Where a visual lesson stands: its working copy's state, else what is published. */
const stateOf = (visual: Visual): TextState =>
  visual.working ?? (visual.publishedNumber ? "published" : "missing");

/**
 * The visual lessons the teacher created (`GET /teach/visual-lessons`), each with its state.
 * The editor is the SLOT described at `visualEditor` in `lib/teach.ts`: until it is set, a row
 * opens nothing, there is no "new visual lesson" button, and a line says why.
 */
export async function VisualLessons({ visuals }: { visuals: Visual[] }) {
  const [t, ts, f] = await Promise.all([
    getTranslations("teach.content.visual"),
    getTranslations("teach.state"),
    getLocale().then(formatters),
  ]);
  const columns: Column<Visual>[] = [
    {
      key: "title",
      header: t("name"),
      cell: (visual) => {
        const name = visual.title ? (
          <span lang={CONTENT_LANG}>{visual.title}</span>
        ) : (
          <span className="font-mono">{visual.slug}</span>
        );
        return (
          <span className="flex flex-col gap-0.5">
            {visualEditor ? (
              <Link
                href={visualEditor.lesson(visual.id)}
                className="text-fg hover:text-accent-hover touch-target underline underline-offset-2"
              >
                {name}
              </Link>
            ) : (
              <span className="text-fg">{name}</span>
            )}
            {visual.title ? (
              <span className="text-12 text-subtle font-mono">{visual.slug}</span>
            ) : null}
          </span>
        );
      },
    },
    {
      key: "state",
      header: t("state"),
      cell: (visual) => (
        <span className="flex flex-col items-start gap-1">
          <Badge tone={stateTone[stateOf(visual)]} size="sm">
            {ts(stateOf(visual))}
          </Badge>
          {visual.working && visual.publishedNumber ? (
            <span className="text-12 text-subtle">
              {t("publishedNumber", { number: visual.publishedNumber })}
            </span>
          ) : null}
        </span>
      ),
    },
    {
      key: "lessons",
      header: t("used"),
      align: "right",
      cell: (visual) => f.number(visual.lessons),
    },
    {
      key: "updatedAt",
      header: t("changed"),
      align: "right",
      cell: (visual) => (visual.updatedAt ? f.dateTime(visual.updatedAt) : "—"),
    },
  ];
  return (
    <Panel id="visual-lessons" title={t("title")} region={visuals.length === 0}>
      <p className="text-14 text-muted m-0">{t("text")}</p>
      {visuals.length === 0 ? (
        <p className="text-14 text-body m-0">{t("empty")}</p>
      ) : (
        <DataTable
          caption={t("title")}
          columns={columns}
          rows={visuals}
          rowKey={(visual) => visual.id}
          minWidth={560}
        />
      )}
      {visualEditor ? (
        <Button asChild variant="outline" size="md" className="self-start">
          <Link href={visualEditor.create}>{t("create")}</Link>
        </Button>
      ) : (
        <p className="text-14 text-muted m-0" data-testid="visual-editor-slot">
          {t("editorSoon")}
        </p>
      )}
    </Panel>
  );
}
