"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import type { Reference } from "@kubesec/content-editor";
import { Button, CheckboxOption, Field, Input, SaveStatus, Select } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { FormError } from "@/components/form-error";
import { saveLessonMeta } from "@/lib/actions/teach";
import { CONTENT_LANG } from "@/lib/content-lang";
import { isSource, isToolVersion } from "@/lib/teach";

type Meta = Schemas["LessonMeta"];
type Form = {
  level: string;
  minutes: string;
  lastChecked: string;
  prerequisiteLessons: string[];
  relatedLabs: string[];
  sources: Schemas["Source"][];
  toolVersions: Schemas["ToolVersion"][];
};

const toggled = (list: string[], id: string, on: boolean) =>
  on ? [...list.filter((item) => item !== id), id] : list.filter((item) => item !== id);

/**
 * What a lesson has in every language alike (contract 3): level, length, when it was last
 * checked, the lessons to take first, the labs that go with it, its sources and tool versions.
 * Saved on its own, at once. A teacher changes it only while the lesson's Uzbek text is not
 * published (409 `lesson-published` after that): the page then shows the values without a form.
 */
export function LessonMetaForm({
  lesson,
  meta,
  lessons,
  labs,
}: {
  lesson: string;
  meta: Meta;
  /** The other lessons of the course. */
  lessons: Reference[];
  labs: Reference[];
}) {
  const t = useTranslations("teach.editor.meta");
  const tb = useTranslations("teach.editor.bar");
  const [form, setForm] = useState<Form>({
    level: meta.level ? String(meta.level) : "",
    minutes: meta.durationSeconds ? String(Math.round(meta.durationSeconds / 60)) : "",
    lastChecked: meta.lastChecked ?? "",
    prerequisiteLessons: meta.prerequisiteLessons,
    relatedLabs: meta.relatedLabs,
    sources: meta.sources,
    toolVersions: meta.toolVersions,
  });
  const [result, setResult] = useState<ActionResult | null>(null);
  const [incomplete, setIncomplete] = useState(false);
  const [pending, startTransition] = useTransition();
  const edit = (changed: Partial<Form>) => {
    setForm((old) => ({ ...old, ...changed }));
    setResult(null);
    setIncomplete(false);
  };

  const save = () => {
    if (!form.sources.every(isSource) || !form.toolVersions.every(isToolVersion)) {
      setIncomplete(true);
      return;
    }
    const minutes = Number(form.minutes) || 0;
    const patch: Schemas["LessonMetaPatch"] = {
      level: form.level ? Number(form.level) : null,
      durationSeconds: minutes > 0 ? minutes * 60 : null,
      lastChecked: form.lastChecked || null,
      prerequisiteLessons: form.prerequisiteLessons,
      relatedLabs: form.relatedLabs,
      sources: form.sources.map((source) => ({
        title: source.title.trim(),
        url: source.url.trim(),
      })),
      toolVersions: form.toolVersions.map((tool) => ({
        tool: tool.tool.trim(),
        version: tool.version.trim(),
      })),
    };
    startTransition(async () => {
      const answer = await saveLessonMeta(lesson, patch);
      startTransition(() => setResult(answer));
    });
  };

  const group = "border-line m-0 flex min-w-0 flex-col gap-2.5 border-0 border-t p-0 pt-3.5";
  const legend = "text-14 text-body mb-1 p-0";
  return (
    <form
      noValidate
      className="flex flex-col gap-3.5"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <Field label={t("level")}>
        <Select value={form.level} onChange={(event) => edit({ level: event.target.value })}>
          <option value="">{t("levelOfCourse")}</option>
          {(["1", "2", "3"] as const).map((level) => (
            <option key={level} value={level}>
              {t(`levels.${level}`)}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={t("minutes")}>
        <Input
          type="number"
          size="md"
          min={0}
          max={600}
          inputMode="numeric"
          value={form.minutes}
          onChange={(event) => edit({ minutes: event.target.value })}
        />
      </Field>
      <Field label={t("lastChecked")}>
        <Input
          type="date"
          size="md"
          value={form.lastChecked}
          onChange={(event) => edit({ lastChecked: event.target.value })}
        />
      </Field>

      <fieldset className={group}>
        <legend className={legend}>{t("prerequisites")}</legend>
        {lessons.length === 0 ? (
          <p className="text-13 text-subtle m-0">{t("noLessons")}</p>
        ) : (
          <div className="flex max-h-56 flex-col overflow-y-auto">
            {lessons.map((item) => (
              <CheckboxOption
                key={item.id}
                label={<span lang={CONTENT_LANG}>{item.title}</span>}
                checked={form.prerequisiteLessons.includes(item.id)}
                onCheckedChange={(on) =>
                  edit({
                    prerequisiteLessons: toggled(form.prerequisiteLessons, item.id, on === true),
                  })
                }
              />
            ))}
          </div>
        )}
      </fieldset>

      <fieldset className={group}>
        <legend className={legend}>{t("labs")}</legend>
        {labs.length === 0 ? (
          <p className="text-13 text-subtle m-0">{t("noLabs")}</p>
        ) : (
          <div className="flex max-h-56 flex-col overflow-y-auto">
            {labs.map((item) => (
              <CheckboxOption
                key={item.id}
                label={<span lang={CONTENT_LANG}>{item.title}</span>}
                checked={form.relatedLabs.includes(item.id)}
                onCheckedChange={(on) =>
                  edit({ relatedLabs: toggled(form.relatedLabs, item.id, on === true) })
                }
              />
            ))}
          </div>
        )}
      </fieldset>

      <fieldset className={group}>
        <legend className={legend}>{t("sources")}</legend>
        {form.sources.map((source, index) => (
          <div
            key={index}
            role="group"
            aria-label={t("sourceN", { n: index + 1 })}
            className="flex flex-col gap-2"
          >
            <Field label={t("sourceTitle")}>
              <Input
                size="md"
                maxLength={200}
                value={source.title}
                onChange={(event) =>
                  edit({
                    sources: form.sources.map((item, i) =>
                      i === index ? { ...item, title: event.target.value } : item,
                    ),
                  })
                }
              />
            </Field>
            <Field label={t("sourceUrl")}>
              <Input
                size="md"
                type="url"
                inputMode="url"
                maxLength={500}
                value={source.url}
                onChange={(event) =>
                  edit({
                    sources: form.sources.map((item, i) =>
                      i === index ? { ...item, url: event.target.value } : item,
                    ),
                  })
                }
              />
            </Field>
            <Button
              type="button"
              variant="outline"
              size="compact"
              className="self-start"
              aria-label={t("removeN", { name: t("sourceN", { n: index + 1 }) })}
              onClick={() => edit({ sources: form.sources.filter((_, i) => i !== index) })}
            >
              {t("remove")}
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="compact"
          className="self-start"
          disabled={form.sources.length >= 30}
          onClick={() => edit({ sources: [...form.sources, { title: "", url: "" }] })}
        >
          {t("addSource")}
        </Button>
      </fieldset>

      <fieldset className={group}>
        <legend className={legend}>{t("tools")}</legend>
        {form.toolVersions.map((tool, index) => (
          <div
            key={index}
            role="group"
            aria-label={t("toolN", { n: index + 1 })}
            className="flex flex-col gap-2"
          >
            <div className="grid grid-cols-2 gap-2.5">
              <Field label={t("tool")}>
                <Input
                  size="md"
                  maxLength={60}
                  value={tool.tool}
                  onChange={(event) =>
                    edit({
                      toolVersions: form.toolVersions.map((item, i) =>
                        i === index ? { ...item, tool: event.target.value } : item,
                      ),
                    })
                  }
                />
              </Field>
              <Field label={t("version")}>
                <Input
                  size="md"
                  maxLength={40}
                  value={tool.version}
                  onChange={(event) =>
                    edit({
                      toolVersions: form.toolVersions.map((item, i) =>
                        i === index ? { ...item, version: event.target.value } : item,
                      ),
                    })
                  }
                />
              </Field>
            </div>
            <Button
              type="button"
              variant="outline"
              size="compact"
              className="self-start"
              aria-label={t("removeN", { name: t("toolN", { n: index + 1 }) })}
              onClick={() =>
                edit({ toolVersions: form.toolVersions.filter((_, i) => i !== index) })
              }
            >
              {t("remove")}
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="compact"
          className="self-start"
          disabled={form.toolVersions.length >= 30}
          onClick={() => edit({ toolVersions: [...form.toolVersions, { tool: "", version: "" }] })}
        >
          {t("addTool")}
        </Button>
      </fieldset>

      {incomplete ? (
        <p role="alert" className="text-14 text-danger m-0">
          {t("incomplete")}
        </p>
      ) : null}
      <FormError result={result} />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="outline" size="md" loading={pending}>
          {t("save")}
        </Button>
        <SaveStatus
          saving={pending}
          savingLabel={tb("saving")}
          saved={result?.ok === true}
          savedLabel={t("saved")}
        />
      </div>
    </form>
  );
}
