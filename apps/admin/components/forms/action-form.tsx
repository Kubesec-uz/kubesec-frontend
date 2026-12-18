"use client";

import type { ActionResult } from "@kubesec/api-client/result";
import { cn, SaveStatus } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useState, useTransition, type ReactNode } from "react";
import { FormError } from "@/components/form-error";
import { UnsavedGuard } from "@/components/forms/unsaved-guard";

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
  /** `submitter` is the `value` of the button that sent the form, for its loading state. */
  children: ReactNode | ((pending: boolean, submitter: string | null) => ReactNode);
}) {
  const t = useTranslations("form");
  const [result, setResult] = useState<ActionResult | null>(null);
  const [submitter, setSubmitter] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  // Changed since it was opened or last saved: leaving asks first (<UnsavedGuard>).
  const [dirty, setDirty] = useState(false);
  return (
    <>
      <form
        id={id}
        className={cn("flex flex-col gap-3.5", className)}
        onInput={() => setDirty(true)}
        onChange={() => setDirty(true)}
        onSubmit={(event) => {
          event.preventDefault();
          if (pending) return;
          const sender = (event.nativeEvent as SubmitEvent).submitter;
          const form = new FormData(event.currentTarget, sender);
          setSubmitter(sender?.getAttribute("value") ?? null);
          setResult(null);
          startTransition(async () => {
            const answer = await save(form);
            startTransition(() => {
              setResult(answer);
              if (answer.ok) setDirty(false);
            });
          });
        }}
      >
        {typeof children === "function" ? children(pending, submitter) : children}
        <div className="contents">
          <SaveStatus
            className="empty:hidden"
            saving={pending}
            savingLabel={t("saving")}
            saved={Boolean(result?.ok)}
            savedLabel={savedLabel ?? t("saved")}
          />
          <FormError result={result} />
        </div>
      </form>
      {/* Outside the form: React events bubble through portals, and its dialog has a form. */}
      <UnsavedGuard dirty={dirty} />
    </>
  );
}
