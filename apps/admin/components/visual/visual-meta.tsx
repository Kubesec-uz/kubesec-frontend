"use client";

import { Field, Input, Select } from "@kubesec/ui";
import type { Localized, VisualData } from "@kubesec/visual-lesson/document";
import { useTranslations } from "next-intl";
import { Panel } from "@/components/panel";
import { LIMITS } from "@/lib/visual";
import { LocalField, problemLine, RowButton, type Tools } from "./visual-fields";

const replaced = <T,>(list: readonly T[], index: number, item: T): T[] =>
  list.map((old, i) => (i === index ? item : old));
const removed = <T,>(list: readonly T[], index: number): T[] => list.filter((_, i) => i !== index);

/** A whole number from a field; the old value while the field is empty or not a number. */
const whole = (value: string, old: number) => {
  const parsed = Number(value);
  return value.trim() === "" || !Number.isInteger(parsed) ? old : parsed;
};

/**
 * What a visual lesson says about itself: title and summary in the language shown; how long it
 * takes and how hard it is; what the learner knows afterwards; and where its statements come
 * from (sources, the day they were last checked, the tool versions they were checked with).
 */
export function VisualMeta({ tools }: { tools: Tools }) {
  const t = useTranslations("visuals.meta");
  const { data, edit } = tools;
  const goals = data.goals ?? [];
  const sources = data.sources ?? [];
  const versions = data.toolVersions ?? [];
  const set = (patch: Partial<VisualData>, tag?: string) =>
    edit((old) => ({ ...old, ...patch }), tag);

  return (
    <Panel id="visual-meta" title={t("title")} className="scroll-mt-20">
      <LocalField
        tools={tools}
        label={t("lessonTitle")}
        pointer="/title"
        value={data.title}
        onChange={(old, title) => ({ ...old, title })}
        maxLength={LIMITS.title}
        required
      />
      <LocalField
        tools={tools}
        label={t("summary")}
        pointer="/summary"
        value={data.summary}
        onChange={(old, summary) => ({ ...old, summary })}
        rows={3}
        maxLength={LIMITS.summary}
        required
      />
      <div className="grid gap-3.5 sm:grid-cols-3">
        <Field label={t("duration")} error={problemLine(tools, "/duration")}>
          <Input
            size="md"
            type="number"
            min={1}
            max={240}
            data-field="/duration"
            value={data.duration}
            onChange={(event) =>
              set({ duration: whole(event.target.value, data.duration) }, "/duration")
            }
          />
        </Field>
        <Field label={t("level")} error={problemLine(tools, "/level")}>
          <Select
            size="md"
            data-field="/level"
            value={String(data.level)}
            onChange={(event) => set({ level: Number(event.target.value) })}
          >
            {[1, 2, 3].map((level) => (
              <option key={level} value={level}>
                {t(`levels.${level as 1 | 2 | 3}`)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t("lastChecked")} error={problemLine(tools, "/lastChecked")}>
          <Input
            size="md"
            type="date"
            data-field="/lastChecked"
            value={data.lastChecked ?? ""}
            onChange={(event) => set({ lastChecked: event.target.value || null }, "/lastChecked")}
          />
        </Field>
      </div>
      <Field label={t("lab")} hint={t("labHint")} error={problemLine(tools, "/labTemplate")}>
        <Input
          size="md"
          data-field="/labTemplate"
          autoComplete="off"
          spellCheck={false}
          className="font-mono"
          value={data.labTemplate ?? ""}
          onChange={(event) => set({ labTemplate: event.target.value || null }, "/labTemplate")}
        />
      </Field>

      <fieldset className="m-0 flex min-w-0 flex-col gap-2.5 border-0 p-0" data-list="goals">
        <legend className="text-14 text-fg mb-2 p-0 font-semibold">{t("goals")}</legend>
        {goals.map((goal, i) => (
          <div key={i} className="flex flex-wrap items-end gap-2.5">
            <div className="min-w-0 flex-1 basis-60">
              <LocalField
                tools={tools}
                label={t("goal", { n: i + 1 })}
                pointer={`/goals/${i}`}
                value={goal}
                onChange={(old, value: Localized) => ({
                  ...old,
                  goals: replaced(old.goals ?? [], i, value),
                })}
                maxLength={LIMITS.title}
              />
            </div>
            <RowButton
              danger
              label={t("removeGoal", { n: i + 1 })}
              onClick={() => set({ goals: removed(goals, i) })}
            >
              {t("remove")}
            </RowButton>
          </div>
        ))}
        <div>
          <RowButton
            disabled={goals.length >= LIMITS.goals}
            onClick={() => set({ goals: [...goals, { uz: "" }] })}
          >
            {t("addGoal")}
          </RowButton>
        </div>
      </fieldset>

      <fieldset className="m-0 flex min-w-0 flex-col gap-2.5 border-0 p-0" data-list="sources">
        <legend className="text-14 text-fg mb-2 p-0 font-semibold">{t("sources")}</legend>
        <p className="text-13 text-subtle m-0">{t("sourcesHint")}</p>
        {sources.map((source, i) => (
          <div key={i} className="flex flex-wrap items-end gap-2.5">
            <Field
              label={t("sourceTitle", { n: i + 1 })}
              className="min-w-0 flex-1 basis-52"
              error={problemLine(tools, `/sources/${i}/title`)}
            >
              <Input
                size="md"
                data-field={`/sources/${i}/title`}
                value={source.title}
                onChange={(event) =>
                  set(
                    { sources: replaced(sources, i, { ...source, title: event.target.value }) },
                    `/sources/${i}/title`,
                  )
                }
              />
            </Field>
            <Field
              label={t("sourceUrl", { n: i + 1 })}
              className="min-w-0 flex-1 basis-52"
              error={problemLine(tools, `/sources/${i}/url`)}
            >
              <Input
                size="md"
                type="url"
                inputMode="url"
                data-field={`/sources/${i}/url`}
                placeholder="https://"
                value={source.url}
                onChange={(event) =>
                  set(
                    { sources: replaced(sources, i, { ...source, url: event.target.value }) },
                    `/sources/${i}/url`,
                  )
                }
              />
            </Field>
            <RowButton
              danger
              label={t("removeSource", { n: i + 1 })}
              onClick={() => set({ sources: removed(sources, i) })}
            >
              {t("remove")}
            </RowButton>
          </div>
        ))}
        <div>
          <RowButton onClick={() => set({ sources: [...sources, { title: "", url: "" }] })}>
            {t("addSource")}
          </RowButton>
        </div>
      </fieldset>

      <fieldset className="m-0 flex min-w-0 flex-col gap-2.5 border-0 p-0" data-list="versions">
        <legend className="text-14 text-fg mb-2 p-0 font-semibold">{t("versions")}</legend>
        {versions.map((item, i) => (
          <div key={i} className="flex flex-wrap items-end gap-2.5">
            <Field
              label={t("tool", { n: i + 1 })}
              className="min-w-0 flex-1 basis-40"
              error={problemLine(tools, `/toolVersions/${i}/tool`)}
            >
              <Input
                size="md"
                value={item.tool}
                onChange={(event) =>
                  set(
                    { toolVersions: replaced(versions, i, { ...item, tool: event.target.value }) },
                    `/toolVersions/${i}/tool`,
                  )
                }
              />
            </Field>
            <Field
              label={t("version", { n: i + 1 })}
              className="min-w-0 flex-1 basis-40"
              error={problemLine(tools, `/toolVersions/${i}/version`)}
            >
              <Input
                size="md"
                value={item.version}
                onChange={(event) =>
                  set(
                    {
                      toolVersions: replaced(versions, i, { ...item, version: event.target.value }),
                    },
                    `/toolVersions/${i}/version`,
                  )
                }
              />
            </Field>
            <RowButton
              danger
              label={t("removeVersion", { n: i + 1 })}
              onClick={() => set({ toolVersions: removed(versions, i) })}
            >
              {t("remove")}
            </RowButton>
          </div>
        ))}
        <div>
          <RowButton
            onClick={() => set({ toolVersions: [...versions, { tool: "", version: "" }] })}
          >
            {t("addVersion")}
          </RowButton>
        </div>
      </fieldset>
    </Panel>
  );
}
