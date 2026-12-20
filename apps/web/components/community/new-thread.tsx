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
import { startTransition, useActionState } from "react";
import { FormError } from "@/components/form-error";
import { createThread } from "@/lib/actions/community";
import { THREAD_LIMITS } from "@/lib/community";

/**
 * "Savol berish": a signed-in user starts a forum thread; on success the action opens it. The form
 * is sent from `onSubmit`, so an error keeps what was typed (a `<form action>` is cleared after
 * every action in React 19).
 */
export function NewThread() {
  const t = useTranslations("community");
  const [result, action, pending] = useActionState(createThread, null as ActionResult | null);
  const invalid = (field: "title" | "tag" | "body") =>
    result && !result.ok && result.error === "validation" && result.fields?.includes(field)
      ? t(`fieldErrors.${field}`)
      : undefined;
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="md">{t("newThread")}</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>{t("newThreadTitle")}</DialogTitle>
        <DialogDescription>{t("newThreadText")}</DialogDescription>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            startTransition(() => action(data));
          }}
          className="flex flex-col gap-3.5"
        >
          <Field label={t("fields.title")} error={invalid("title")}>
            <Input
              name="title"
              required
              minLength={THREAD_LIMITS.title[0]}
              maxLength={THREAD_LIMITS.title[1]}
            />
          </Field>
          <Field label={t("fields.tag")} hint={t("fields.tagHint")} error={invalid("tag")}>
            <Input
              name="tag"
              required
              maxLength={THREAD_LIMITS.tag[1] + 1}
              autoCapitalize="none"
              spellCheck={false}
            />
          </Field>
          <Field label={t("fields.body")} error={invalid("body")}>
            <Textarea name="body" required rows={6} maxLength={THREAD_LIMITS.body[1]} />
          </Field>
          {result && !result.ok && !(result.error === "validation" && result.fields?.length) ? (
            <FormError result={result} />
          ) : null}
          <div className="flex flex-wrap justify-end gap-2.5">
            <DialogClose asChild>
              <Button type="button" variant="outline" size="md">
                {t("cancel")}
              </Button>
            </DialogClose>
            <Button type="submit" size="md" loading={pending}>
              {t("post")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
