"use client";

import type { ActionResult } from "@kubesec/api-client/result";
import { cn } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useState, useTransition, type ReactNode } from "react";
import { FormError } from "@/components/form-error";

/**
 * A form that calls a Server Action with typed arguments and says how it went. It uses `onSubmit`
 * and not React's `action`, because that empties the fields also when the API refused them.
 */
export function ActionForm({
  id,
  save,
  savedLabel,
  className,
  children,
}: {
  id?: string;
  save: (form: FormData) => Promise<ActionResult>;
  /** Shown after it worked; default "Saqlandi". */
  savedLabel?: string;
  className?: string;
  children: ReactNode | ((pending: boolean) => ReactNode);
}) {
  const t = useTranslations("form");
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <form
      id={id}
      className={cn("flex flex-col gap-3.5", className)}
      onSubmit={(event) => {
        event.preventDefault();
        if (pending) return;
        const submitter = (event.nativeEvent as SubmitEvent).submitter;
        const form = new FormData(event.currentTarget, submitter);
        setResult(null);
        startTransition(async () => {
          const answer = await save(form);
          startTransition(() => setResult(answer));
        });
      }}
    >
      {typeof children === "function" ? children(pending) : children}
      <div className="contents">
        <span role="status" className="text-14 text-green-light empty:hidden">
          {pending ? t("saving") : result?.ok ? (savedLabel ?? t("saved")) : null}
        </span>
        <FormError result={result} />
      </div>
    </form>
  );
}
