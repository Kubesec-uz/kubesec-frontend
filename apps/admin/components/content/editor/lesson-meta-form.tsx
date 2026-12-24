"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import type { Reference } from "@kubesec/content-editor";
import { Button, Field, Input, SaveStatus, Select } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { FormError } from "@/components/form-error";
import { Repeater } from "@/components/forms/repeater";
import { UnsavedGuard } from "@/components/forms/unsaved-guard";
import { saveLessonMeta } from "@/lib/actions/content";
import { outlineButton } from "@/lib/buttons";
import { withPlace } from "@/lib/content";
import { MultiPicker } from "./multi-picker";

type Meta = Schemas["LessonMeta"];
type Form = {
  level: string;
  minutes: string;
  seconds: string;
  lastChecked: string;
  prerequisiteLessons: string[];
  relatedLabs: string[];
  sources: Schemas["Source"][];
  toolVersions: Schemas["ToolVersion"][];
  moduleId: string;
  order: string;
};

const HTTPS = /^https:\/\/[^\s/]+/i;

/**
 * What a lesson has in every language alike (step 21 contract, 3): level, the lessons to know
 * first, the sources its statements were checked against, the labs that go with it, when it was
 * last checked and with which tool versions, its length, and its module and place in it. Saved
 * on its own, at once: it is not part of a language's draft.
 */
export function LessonMetaForm({
  lesson,
  course,
  modules,
  meta,
  place,
  lessons,
  labs,
}: {
  lesson: string;
  course: string;
  modules: Schemas["AdminModule"][];
  meta: Meta;
  place: { moduleId: string; order: number };
  /** The other lessons of the course. */
  lessons: Reference[];
  labs: Reference[];
}) {
  const t = useTranslations("contentEditor.meta");
  const tf = useTranslations("form");
  const seconds = meta.durationSeconds ?? 0;
  const [form, setForm] = useState<Form>({
    level: meta.level ? String(meta.level) : "",
    minutes: seconds ? String(Math.floor(seconds / 60)) : "",
    seconds: seconds % 60 ? String(seconds % 60) : "",
    lastChecked: meta.lastChecked ?? "",
    prerequisiteLessons: meta.prerequisiteLessons,
    relatedLabs: meta.relatedLabs,
    sources: meta.sources,
    toolVersions: meta.toolVersions,
    moduleId: place.moduleId,
    order: String(place.order),
  });
  const [dirty, setDirty] = useState(false);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [checked, setChecked] = useState(false);
  const [pending, startTransition] = useTransition();
  const edit = (changed: Partial<Form>) => {
    setForm((old) => ({ ...old, ...changed }));
    setDirty(true);
    setResult(null);
  };

  const badSource = (source: Schemas["Source"]) =>
    source.title.trim() === "" || !HTTPS.test(source.url.trim());
  const badTool = (tool: Schemas["ToolVersion"]) =>
    tool.tool.trim() === "" || tool.version.trim() === "";
  const placeChanged = form.moduleId !== place.moduleId || Number(form.order) !== place.order;
  const lessonsInModule =
    modules
      .find((module) => module.id === form.moduleId)
      ?.lessons.filter((item) => item.id !== lesson).length ?? 0;

  const save = () => {
    setChecked(true);
    if (form.sources.some(badSource) || form.toolVersions.some(badTool)) {
      setResult({ ok: false, error: "validation" });
      return;
    }
    const total = (Number(form.minutes) || 0) * 60 + (Number(form.seconds) || 0);
    const patch: Schemas["LessonMetaPatch"] = {
      level: form.level ? Number(form.level) : null,
      durationSeconds: total || null,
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
    const outline = placeChanged
      ? { course, modules: withPlace(modules, lesson, form.moduleId, Number(form.order) || 1) }
      : null;
    setResult(null);
    startTransition(async () => {
      const answer = await saveLessonMeta(lesson, patch, outline);
      startTransition(() => {
        setResult(answer);
        if (answer.ok) {
          setDirty(false);
          setChecked(false);
        }
      });
    });
  };

  return (
    <>
      <form
        className="flex flex-col gap-3.5"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <Field label={t("level")}>
          <Select
            size="md"
            value={form.level}
            onChange={(event) => edit({ level: event.target.value })}
          >
            <option value="">{t("levelOfCourse")}</option>
            {["1", "2", "3"].map((level) => (
              <option key={level} value={level}>
                {t(`levels.${level as "1" | "2" | "3"}`)}
              </option>
            ))}
          </Select>
        </Field>
        <div className="flex flex-wrap gap-3.5">
          <Field label={t("minutes")} className="flex-[1_1_110px]">
            <Input
              size="md"
              type="number"
              min={0}
              max={1439}
              value={form.minutes}
              onChange={(event) => edit({ minutes: event.target.value })}
            />
          </Field>
          <Field label={t("seconds")} className="flex-[1_1_110px]">
            <Input
              size="md"
              type="number"
              min={0}
              max={59}
              value={form.seconds}
              onChange={(event) => edit({ seconds: event.target.value })}
            />
          </Field>
        </div>
        <div className="flex flex-wrap gap-3.5">
          <Field label={t("module")} className="flex-[2_1_180px]">
            <Select
              size="md"
              value={form.moduleId}
              onChange={(event) => edit({ moduleId: event.target.value })}
            >
              {modules.map((module, index) => (
                <option key={module.id} value={module.id}>
                  {index + 1}. {module.title}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("order")} className="flex-[1_1_100px]">
            <Input
              size="md"
              type="number"
              min={1}
              max={lessonsInModule + 1}
              value={form.order}
              onChange={(event) => edit({ order: event.target.value })}
            />
          </Field>
        </div>
        <Field label={t("lastChecked")} hint={t("lastCheckedHint")}>
          <Input
            size="md"
            type="date"
            value={form.lastChecked}
            onChange={(event) => edit({ lastChecked: event.target.value })}
          />
        </Field>
        <MultiPicker
          label={t("prerequisites")}
          addLabel={t("addPrerequisite")}
          value={form.prerequisiteLessons}
          onChange={(prerequisiteLessons) => edit({ prerequisiteLessons })}
          options={lessons}
          max={20}
        />
        <MultiPicker
          label={t("relatedLabs")}
          addLabel={t("addLab")}
          value={form.relatedLabs}
          onChange={(relatedLabs) => edit({ relatedLabs })}
          options={labs}
          max={20}
        />
        <Repeater
          label={t("sources")}
          items={form.sources}
          onChange={(sources) => edit({ sources })}
          itemLabel={(n) => t("sourceN", { n })}
          addLabel={t("addSource")}
          empty={{ title: "", url: "" }}
          max={30}
        >
          {(source, change) => (
            <>
              <Field
                label={t("sourceTitle")}
                error={checked && source.title.trim() === "" ? t("required") : undefined}
              >
                <Input
                  size="md"
                  required
                  aria-required
                  maxLength={200}
                  value={source.title}
                  onChange={(event) => change({ title: event.target.value })}
                />
              </Field>
              <Field
                label={t("sourceUrl")}
                hint={t("sourceUrlHint")}
                // Said while typing: an address that is not https is never accepted.
                error={
                  (checked || source.url.trim() !== "") && !HTTPS.test(source.url.trim())
                    ? t("https")
                    : undefined
                }
              >
                <Input
                  size="md"
                  type="text"
                  inputMode="url"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  aria-required
                  maxLength={2000}
                  value={source.url}
                  onChange={(event) => change({ url: event.target.value })}
                />
              </Field>
            </>
          )}
        </Repeater>
        <Repeater
          label={t("toolVersions")}
          items={form.toolVersions}
          onChange={(toolVersions) => edit({ toolVersions })}
          itemLabel={(n) => t("toolN", { n })}
          addLabel={t("addTool")}
          empty={{ tool: "", version: "" }}
          max={20}
        >
          {(tool, change) => (
            <div className="flex flex-wrap gap-3.5">
              <Field
                label={t("tool")}
                error={checked && tool.tool.trim() === "" ? t("required") : undefined}
                className="flex-[1_1_120px]"
              >
                <Input
                  size="md"
                  className="font-mono"
                  required
                  aria-required
                  maxLength={60}
                  value={tool.tool}
                  onChange={(event) => change({ tool: event.target.value })}
                />
              </Field>
              <Field
                label={t("version")}
                error={checked && tool.version.trim() === "" ? t("required") : undefined}
                className="flex-[1_1_100px]"
              >
                <Input
                  size="md"
                  className="font-mono"
                  required
                  aria-required
                  maxLength={40}
                  value={tool.version}
                  onChange={(event) => change({ version: event.target.value })}
                />
              </Field>
            </div>
          )}
        </Repeater>
        <Button type="submit" {...outlineButton} className="self-start px-[22px]" loading={pending}>
          {t("save")}
        </Button>
        <SaveStatus
          className="empty:hidden"
          saving={pending}
          savingLabel={tf("saving")}
          saved={Boolean(result?.ok)}
          savedLabel={t("saved")}
        />
        <FormError result={result} />
      </form>
      {/* Outside the form: React events bubble through portals, and its dialog has a form. */}
      <UnsavedGuard dirty={dirty} />
    </>
  );
}
