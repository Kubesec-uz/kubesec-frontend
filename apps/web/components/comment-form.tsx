"use client";

import type { ActionResult } from "@kubesec/api-client/result";
import { Button, cn, Field, Textarea } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { startTransition, useActionState, useEffect, useRef } from "react";
import { FormError } from "@/components/form-error";
import { addComment } from "@/lib/actions/community";

/**
 * A comment, or a reply to a forum thread (`kind`). Sent from `onSubmit`, so an error keeps the
 * text (a `<form action>` is cleared after every action in React 19); a success clears it.
 */
export function CommentForm({
  target,
  path,
  placeholder,
  tone,
  kind = "comments",
}: {
  target: string;
  path: string;
  placeholder: string;
  /** `card` on the tutorials page and in the forum, `base` inside the articles' panel. */
  tone: "card" | "base";
  kind?: "comments" | "replies";
}) {
  const t = useTranslations(kind);
  const form = useRef<HTMLFormElement>(null);
  const [result, action, pending] = useActionState(
    addComment.bind(null, target, path),
    null as ActionResult | null,
  );
  useEffect(() => {
    if (result?.ok) form.current?.reset();
  }, [result]);
  return (
    <form
      ref={form}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => action(data));
      }}
      className="flex flex-col gap-3.5"
    >
      <Field label={t("label")}>
        <Textarea
          name="comment"
          required
          maxLength={5000}
          placeholder={placeholder}
          tone={tone === "card" ? "card" : undefined}
          className={cn(tone === "base" && "bg-base")}
        />
      </Field>
      <FormError result={result} />
      <Button
        type="submit"
        size="md"
        loading={pending}
        className="text-14 min-h-11 self-start px-[21px] py-0"
      >
        {t("send")}
      </Button>
    </form>
  );
}
