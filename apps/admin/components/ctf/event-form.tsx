"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { Button, Field, Input, Select } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { RichTextField } from "@/components/content/pages/rich-text-field";
import { ActionForm } from "@/components/forms/action-form";
import { createEvent, saveEvent } from "@/lib/actions/ctf";
import {
  apiTime,
  asEventAccess,
  asEventMode,
  CTF_LIMITS,
  EVENT_ACCESS,
  EVENT_MODES,
  hasStarted,
  isCtfSlug,
  localTime,
  richSource,
} from "@/lib/ctf";
import { number, text } from "@/lib/form";
import { sourceToRichText } from "@kubesec/content-editor/blocks";
import { isUuid } from "@/lib/params";

type Event = Schemas["AdminEvent"];

const invalid = (...fields: string[]): ActionResult => ({
  ok: false,
  error: "validation",
  fields,
});

/**
 * An event's settings: its title per language, its times, who may join, solo or teams. Times
 * are typed and shown in Tashkent time and sent as UTC. Without `event` it is the form of a new
 * one, which also asks for the slug (the event's address on the site, fixed afterwards). Once
 * the event has started, its start and its team size are no longer sent.
 */
export function EventForm({ event }: { event?: Event }) {
  const t = useTranslations("ctf.event");
  const [access, setAccess] = useState<Schemas["EventAccess"]>(event?.access ?? "everyone");
  const [mode, setMode] = useState<Schemas["EventMode"]>(event?.mode ?? "solo");
  const [description, setDescription] = useState(() => richSource(event?.description));
  const started = event ? hasStarted(event.state) : false;

  const save = async (form: FormData): Promise<ActionResult> => {
    const title = text(form, "title");
    if (!title) return invalid("title");
    const startsAt = started ? null : apiTime(text(form, "startsAt"));
    const endsAt = apiTime(text(form, "endsAt"));
    const freeze = text(form, "freezeAt");
    const freezeAt = freeze ? apiTime(freeze) : null;
    if (!started && !startsAt) return invalid("startsAt");
    if (!endsAt) return invalid("endsAt");
    if (freeze && !freezeAt) return invalid("freezeAt");
    const from = startsAt ?? event?.startsAt ?? "";
    if (Date.parse(endsAt) <= Date.parse(from)) return invalid("endsAt");
    if (freezeAt && (freezeAt <= from || freezeAt >= endsAt)) return invalid("freezeAt");
    const classId = access === "class" ? text(form, "classId") : null;
    if (access === "class" && (!classId || !isUuid(classId))) return invalid("classId");
    const size = mode === "teams" ? number(form, "maxTeamSize") : null;
    const { min, max } = CTF_LIMITS.teamSize;
    if (mode === "teams" && !started && (size === null || size < min || size > max)) {
      return invalid("maxTeamSize");
    }
    const shared = {
      title,
      titleRu: text(form, "titleRu") || null,
      titleEn: text(form, "titleEn") || null,
      description: description.trim() ? sourceToRichText(description) : null,
      endsAt,
      freezeAt,
      access,
      classId,
      mode,
    };
    if (event) {
      return saveEvent(event.id, {
        ...shared,
        ...(started ? {} : { startsAt, maxTeamSize: size }),
        scoreboardRevealed: form.get("scoreboardRevealed") === "on",
      });
    }
    const slug = text(form, "slug");
    if (!isCtfSlug(slug) || slug === "competitions") return invalid("slug");
    return createEvent({ ...shared, slug, startsAt: startsAt ?? "", maxTeamSize: size });
  };

  return (
    <ActionForm save={save}>
      {(pending) => (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(240px,100%),1fr))] gap-3.5">
            <Field label={t("titleUz")}>
              <Input
                size="md"
                name="title"
                lang="uz"
                required
                maxLength={200}
                defaultValue={event?.title ?? ""}
              />
            </Field>
            <Field label={t("titleRu")} hint={t("titleOptional")}>
              <Input
                size="md"
                name="titleRu"
                lang="ru"
                maxLength={200}
                defaultValue={event?.titleRu ?? ""}
              />
            </Field>
            <Field label={t("titleEn")} hint={t("titleOptional")}>
              <Input
                size="md"
                name="titleEn"
                lang="en"
                maxLength={200}
                defaultValue={event?.titleEn ?? ""}
              />
            </Field>
          </div>
          {event ? null : (
            <Field label={t("slug")} hint={t("slugHint")} className="max-w-[420px]">
              <Input
                size="md"
                name="slug"
                required
                maxLength={120}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                autoCapitalize="off"
                spellCheck={false}
                className="font-mono"
              />
            </Field>
          )}
          <fieldset className="m-0 flex min-w-0 flex-col gap-3.5 border-0 p-0">
            <legend className="text-14 text-fg mb-2 p-0 font-semibold">{t("times")}</legend>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-3.5">
              <Field label={t("startsAt")} hint={started ? t("startFixed") : undefined}>
                <Input
                  size="md"
                  type="datetime-local"
                  name="startsAt"
                  required={!started}
                  disabled={started}
                  defaultValue={localTime(event?.startsAt)}
                />
              </Field>
              <Field label={t("endsAt")}>
                <Input
                  size="md"
                  type="datetime-local"
                  name="endsAt"
                  required
                  defaultValue={localTime(event?.endsAt)}
                />
              </Field>
              <Field label={t("freezeAt")} hint={t("freezeHint")}>
                <Input
                  size="md"
                  type="datetime-local"
                  name="freezeAt"
                  defaultValue={localTime(event?.freezeAt)}
                />
              </Field>
            </div>
            <p className="text-13 text-subtle m-0">{t("zone")}</p>
          </fieldset>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-3.5">
            <Field label={t("access")} hint={t(`accessHint.${access}`)}>
              <Select
                size="md"
                name="access"
                value={access}
                onChange={(change) => setAccess(asEventAccess(change.target.value) ?? "everyone")}
              >
                {EVENT_ACCESS.map((option) => (
                  <option key={option} value={option}>
                    {t(`accesses.${option}`)}
                  </option>
                ))}
              </Select>
            </Field>
            {access === "class" ? (
              <Field label={t("classId")} hint={t("classIdHint")}>
                <Input
                  size="md"
                  name="classId"
                  required
                  autoComplete="off"
                  spellCheck={false}
                  className="font-mono"
                  defaultValue={event?.classId ?? ""}
                />
              </Field>
            ) : null}
            <Field label={t("mode")}>
              <Select
                size="md"
                name="mode"
                value={mode}
                onChange={(change) => setMode(asEventMode(change.target.value) ?? "solo")}
              >
                {EVENT_MODES.map((option) => (
                  <option key={option} value={option}>
                    {t(`modes.${option}`)}
                  </option>
                ))}
              </Select>
            </Field>
            {mode === "teams" ? (
              <Field
                label={t("maxTeamSize")}
                hint={started ? t("teamSizeFixed") : t("teamSizeHint", CTF_LIMITS.teamSize)}
              >
                <Input
                  size="md"
                  type="number"
                  name="maxTeamSize"
                  min={CTF_LIMITS.teamSize.min}
                  max={CTF_LIMITS.teamSize.max}
                  disabled={started}
                  defaultValue={event?.maxTeamSize ?? 4}
                />
              </Field>
            ) : null}
          </div>
          <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
            <legend className="text-14 text-fg mb-2 p-0 font-semibold">{t("description")}</legend>
            <RichTextField lang="uz" value={description} onChange={setDescription} />
          </fieldset>
          {event ? (
            <label className="text-14 text-body flex min-h-11 items-center gap-2.5">
              <input
                type="checkbox"
                name="scoreboardRevealed"
                defaultChecked={event.scoreboardRevealed}
                className="accent-accent size-[18px]"
              />
              {t("revealed")}
            </label>
          ) : null}
          <Button type="submit" loading={pending} className="self-start">
            {event ? t("save") : t("create")}
          </Button>
        </>
      )}
    </ActionForm>
  );
}
