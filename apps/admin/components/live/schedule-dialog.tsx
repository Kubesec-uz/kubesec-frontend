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
import { ActionForm } from "@/components/forms/action-form";
import { scheduleLive } from "@/lib/actions/live";

/** "Dars rejalashtirish": title, time (Tashkent), length, teacher and provider. */
export function ScheduleDialog({
  providers,
  teachers,
}: {
  providers: Schemas["LiveProviderKind"][];
  teachers: { id: string; name: string }[];
}) {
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
                <Input name="title" required maxLength={160} />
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
                <Field label={t("teacher")}>
                  <Select name="teacherId" required>
                    {teachers.map((teacher) => (
                      <option key={teacher.id} value={teacher.id}>
                        {teacher.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label={t("provider")}>
                  <Select name="provider" required>
                    {providers.map((provider) => (
                      <option key={provider} value={provider}>
                        {t(`providers.${provider}`)}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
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
