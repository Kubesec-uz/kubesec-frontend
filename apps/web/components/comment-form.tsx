"use client";

import type { ActionResult } from "@kubesec/api-client/result";
import { Button, cn, Field, Textarea } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { FormError } from "@/components/form-error";
import { addComment } from "@/lib/actions/community";

export function CommentForm({
  target,
  path,
  placeholder,
  tone,
}: {
  target: string;
  path: string;
  placeholder: string;
  /** `card` on the tutorials page, `base` inside the articles' panel. */
  tone: "card" | "base";
}) {
  const t = useTranslations("comments");
  const [result, action, pending] = useActionState(
    addComment.bind(null, target, path),
    null as ActionResult | null,
  );
  return (
    <form action={action} className="flex flex-col gap-3.5">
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
        disabled={pending}
        className="text-14 min-h-11 self-start px-[21px] py-0"
      >
        {t("send")}
      </Button>
    </form>
  );
}
