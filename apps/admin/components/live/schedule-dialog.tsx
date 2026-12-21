"use client";

import type { Schemas } from "@kubesec/api-client";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
  Field,
  Input,
  Select,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { SOURCE_LANG } from "@/components/content";
import { ActionForm } from "@/components/forms/action-form";
import { scheduleLive } from "@/lib/actions/live";
import { TeacherPicker } from "./teacher-picker";

/** "Dars rejalashtirish": title, time (Tashkent), length, provider and teacher. */
export function ScheduleDialog({ providers }: { providers: Schemas["LiveProviderKind"][] }) {
  const t = useTranslations("live.schedule");
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button disabled={providers.length === 0}>{t("open")}</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>{t("title")}</DialogTitle>
        <DialogDescription>{t("text")}</DialogDescription>
        <ActionForm
          save={async (form) => {
            const result = await scheduleLive(form);
            if (result.ok) setOpen(false);
            return result;
          }}
        >
          {(pending) => (
            <>
              <Field label={t("name")}>
                <Input lang={SOURCE_LANG} name="title" required maxLength={160} />
              </Field>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <Field label={t("startsAt")} hint={t("zone")}>
                  <Input type="datetime-local" name="startsAt" required />
                </Field>
                <Field label={t("duration")}>
                  <Input
                    type="number"
                    name="durationMin"
                    min={15}
                    max={480}
                    step={5}
                    defaultValue={90}
                  />
                </Field>
              </div>
              <Field label={t("provider")}>
                <Select name="provider" required>
                  {providers.map((provider) => (
                    <option key={provider} value={provider}>
                      {t(`providers.${provider}`)}
                    </option>
                  ))}
                </Select>
              </Field>
              <TeacherPicker />
              <DialogFooter>
                <Button type="submit" size="md" loading={pending}>
                  {t("submit")}
                </Button>
              </DialogFooter>
            </>
          )}
        </ActionForm>
      </DialogContent>
    </Dialog>
  );
}
