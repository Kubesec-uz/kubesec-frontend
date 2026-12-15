"use client";

import type { ActionResult } from "@kubesec/api-client/result";
import { Switch } from "@kubesec/ui";
import { useState, useTransition } from "react";
import { FormError } from "@/components/form-error";

/** A switch that saves at once and goes back when that fails. */
export function SettingSwitch({
  on,
  save,
  labelId,
}: {
  on: boolean;
  save: (on: boolean) => Promise<ActionResult>;
  /** Id of the row's title; its note is `${labelId}-text`. */
  labelId: string;
}) {
  const [checked, setChecked] = useState(on);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <span className="flex items-center gap-3">
      <FormError result={result} />
      <Switch
        checked={checked}
        disabled={pending}
        onCheckedChange={(next) => {
          setChecked(next);
          startTransition(async () => {
            const saved = await save(next);
            startTransition(() => {
              setResult(saved);
              if (!saved.ok) setChecked(!next);
            });
          });
        }}
        aria-labelledby={labelId}
        aria-describedby={`${labelId}-text`}
      />
    </span>
  );
}
