"use client";

import type { ActionResult } from "@kubesec/api-client/result";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  Field,
  Input,
  Textarea,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { FormError } from "@/components/form-error";
import { createClass } from "@/lib/actions/classroom";

/** "O'qituvchi rejimi": a teacher starts a class. */
export function CreateClass() {
  const t = useTranslations("classes.create");
  const [result, action, pending] = useActionState(createClass, null as ActionResult | null);
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="md">
          {t("open")}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>{t("title")}</DialogTitle>
        <DialogDescription>{t("text")}</DialogDescription>
        <form action={action} className="flex flex-col gap-3.5">
          <Field label={t("name")}>
            <Input name="name" required maxLength={120} />
          </Field>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <Field label={t("subject")}>
              <Input name="subject" maxLength={80} />
            </Field>
            <Field label={t("group")}>
              <Input name="group" maxLength={40} />
            </Field>
          </div>
          <Field label={t("description")}>
            <Textarea name="description" maxLength={1000} />
          </Field>
          <FormError result={result} />
          <div className="flex flex-wrap justify-end gap-2.5">
            <DialogClose asChild>
              <Button type="button" variant="outline" size="md">
                {t("cancel")}
              </Button>
            </DialogClose>
            <Button type="submit" size="md" loading={pending}>
              {t("submit")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
