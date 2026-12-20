"use client";

import type { Schemas } from "@kubesec/api-client";
import { Badge, Button, Field, Input } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { ActionButton } from "@/components/forms/action-button";
import { ActionForm } from "@/components/forms/action-form";
import { saveLabSettings } from "@/lib/actions/labs";
import { outlineButton } from "@/lib/buttons";
import { number } from "@/lib/form";

type Settings = Schemas["LabSettings"];

/** The kill switch: pausing asks first; it stops new sessions, running ones go on. */
export function KillSwitch({ settings }: { settings: Settings }) {
  const t = useTranslations("labs.killSwitch");
  const { paused } = settings;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <Badge tone={paused ? "danger" : "green"}>{t(paused ? "paused" : "open")}</Badge>
        <p className="text-15 text-muted m-0">{t(paused ? "pausedText" : "openText")}</p>
      </div>
      {paused ? (
        <ActionButton
          {...outlineButton}
          run={() => saveLabSettings({ ...settings, paused: false })}
          doneLabel={t("done")}
        >
          {t("resume")}
        </ActionButton>
      ) : (
        <ActionButton
          variant="danger-outline"
          size="lg"
          className="text-danger-light px-[22px]"
          run={() => saveLabSettings({ ...settings, paused: true })}
          confirm={{ title: t("confirmTitle"), text: t("confirmText"), action: t("confirm") }}
          doneLabel={t("done")}
        >
          {t("pause")}
        </ActionButton>
      )}
    </div>
  );
}

const LIMITS = [
  "maxActivePerUser",
  "dailyMinutesPerUser",
  "checkRunsPerMinute",
  "maxQueue",
  "terminalIdleSeconds",
  "terminalsPerUser",
] as const satisfies readonly (keyof Settings)[];

/** The limits (D-126 defaults until changed here); the kill switch keeps its state. */
export function LimitsForm({ settings }: { settings: Settings }) {
  const t = useTranslations("labs.limits");
  return (
    <ActionForm
      save={(form) => {
        const next = { ...settings };
        for (const key of LIMITS) next[key] = number(form, key) ?? 0;
        return saveLabSettings(next);
      }}
    >
      {(pending) => (
        <>
          <p className="text-14 text-muted m-0">{t("text")}</p>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(240px,100%),1fr))] gap-3.5">
            {LIMITS.map((key) => (
              <Field key={key} label={t(`fields.${key}`)}>
                <Input
                  name={key}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  required
                  defaultValue={settings[key]}
                />
              </Field>
            ))}
          </div>
          <Button type="submit" loading={pending} className="self-start">
            {t("save")}
          </Button>
        </>
      )}
    </ActionForm>
  );
}
