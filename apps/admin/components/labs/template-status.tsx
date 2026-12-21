"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { Badge, Button } from "@kubesec/ui";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { FormError } from "@/components/form-error";
import { ActionButton } from "@/components/forms/action-button";
import { setTemplateStatus, startTestRun } from "@/lib/actions/labs";
import { outlineButton } from "@/lib/buttons";
import { formatsFor } from "@/lib/format";
import { sessionStateTone } from "@/lib/tones";

type Template = Schemas["AdminTemplate"];
type Status = Schemas["TemplateStatus"];

/** The moves the contract allows from each status (`docs/step13-contract.md`, Templates). */
const MOVES: Record<Status, Status[]> = {
  draft: ["testing", "published"],
  testing: ["published", "draft"],
  published: ["disabled"],
  disabled: ["published"],
};

/** Publishing replaces the published version and disabling stops new sessions: both ask first. */
export function TemplateStatusActions({ template }: { template: Template }) {
  const t = useTranslations("labTemplate");
  const ask = {
    published: { title: t("publishTitle"), text: t("publishText"), action: t("publishConfirm") },
    disabled: { title: t("disableTitle"), text: t("disableText"), action: t("disableConfirm") },
  } as Partial<Record<Status, { title: string; text: string; action: string }>>;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-15 text-muted m-0">{t(`statusText.${template.status}`)}</p>
      <div className="flex flex-wrap items-start gap-2.5">
        {MOVES[template.status].map((status) => (
          <ActionButton
            key={status}
            {...(status === "published" ? { size: "lg" as const } : outlineButton)}
            run={() => setTemplateStatus(template.id, template.version, status)}
            confirm={ask[status]}
            doneLabel={t("changed")}
          >
            {t(`moves.${status}`)}
          </ActionButton>
        ))}
      </div>
    </div>
  );
}

/** "Sinov": starts a test run of this version for the administrator and shows how it went. */
export function TestRun({ template }: { template: Template }) {
  const t = useTranslations("labTemplate.test");
  const tl = useTranslations("labs");
  const f = formatsFor(useLocale());
  const [result, setResult] = useState<ActionResult<Schemas["LabSession"]> | null>(null);
  const [pending, startTransition] = useTransition();
  const started = result?.ok ? result.data : null;
  const last = started ?? template.lastTestRun ?? null;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-15 text-muted m-0">{t("text")}</p>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          {...outlineButton}
          loading={pending}
          disabled={template.status === "disabled"}
          onClick={() =>
            startTransition(async () => {
              const answer = await startTestRun(template.id, template.version);
              startTransition(() => setResult(answer));
            })
          }
        >
          {t("start")}
        </Button>
        <span role="status" className="text-14 text-green-light empty:hidden">
          {started && !pending ? t("started") : null}
        </span>
      </div>
      <FormError result={result} />
      {last ? (
        <div className="text-14 text-muted flex flex-wrap items-center gap-2">
          <Badge tone={sessionStateTone[last.state]}>{tl(`state.${last.state}`)}</Badge>
          <span>
            {t("last", {
              state: tl(`state.${last.state}`),
              time: f.dateTime(last.queuedAt),
            })}
          </span>
          <code className="text-13 text-subtle font-mono wrap-anywhere">
            {t("session", { id: last.id })}
          </code>
        </div>
      ) : (
        <span className="text-14 text-subtle">{t("none")}</span>
      )}
    </div>
  );
}
