"use client";

import type { ActionResult } from "@kubesec/api-client/result";
import { Button, Field, Input, Select, toast } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useActionState, useEffect, useRef, useState } from "react";
import { FormError } from "@/components/form-error";
import { AfterLessonChoice } from "@/components/live/after-lesson";
import { scheduleLesson } from "@/lib/actions/live";
import { CONTENT_LANG } from "@/lib/content-lang";
import type { Schemas } from "@kubesec/api-client";

/** A teacher plans a lesson: title, time (Tashkent), length, provider, and a class if it is for one. */
export function ScheduleForm({
  classes,
  providers,
  classId,
  videoAfterLesson,
}: {
  classes: { id: string; name: string }[];
  providers: Schemas["LiveProviderKind"][];
  classId?: string;
  /** The platform's setting for YouTube videos after the lesson; `null` when it is not known. */
  videoAfterLesson: Schemas["VideoAfterLesson"] | null;
}) {
  const t = useTranslations("live.schedule");
  const [result, action, pending] = useActionState(
    scheduleLesson,
    null as ActionResult<Schemas["LiveLesson"]> | null,
  );
  const form = useRef<HTMLFormElement>(null);
  const [provider, setProvider] = useState(providers[0]);
  // A planned lesson starts the form anew, the choices of the last one included.
  const [planned, setPlanned] = useState(result);
  if (result?.ok && result !== planned) {
    setPlanned(result);
    setProvider(providers[0]);
  }
  useEffect(() => {
    if (result?.ok) {
      form.current?.reset();
      toast({ tone: "success", title: t("done") });
    }
  }, [result, t]);
  return (
    <form ref={form} action={action} className="flex flex-col gap-3.5">
      <Field label={t("title")}>
        <Input name="title" required maxLength={160} />
      </Field>
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <Field label={t("startsAt")} hint={t("zone")}>
          <Input type="datetime-local" name="startsAt" required />
        </Field>
        <Field label={t("duration")}>
          <Input type="number" name="durationMin" min={15} max={480} step={5} defaultValue={90} />
        </Field>
        <Field label={t("provider")}>
          <Select
            name="provider"
            required
            value={provider}
            onChange={({ target }) => setProvider(providers.find((kind) => kind === target.value))}
          >
            {providers.map((provider) => (
              <option key={provider} value={provider}>
                {t(`providers.${provider}`)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t("class")}>
          <Select name="classId" defaultValue={classId ?? ""}>
            <option value="">{t("noClass")}</option>
            {classes.map((item) => (
              <option key={item.id} lang={CONTENT_LANG} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      {provider === "youtube" ? (
        <AfterLessonChoice key={planned?.ok ? planned.data.id : ""} fallback={videoAfterLesson} />
      ) : null}
      <FormError result={result} />
      <Button type="submit" size="md" loading={pending} className="self-start">
        {t("submit")}
      </Button>
    </form>
  );
}
