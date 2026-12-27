"use client";

import type { Schemas } from "@kubesec/api-client";
import { Button, CopyButton, Field, Input } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ActionButton } from "@/components/forms/action-button";
import { ActionForm } from "@/components/forms/action-form";
import { createInvite, revokeInvite } from "@/lib/actions/invites";
import { outlineButton } from "@/lib/buttons";
import { number, text } from "@/lib/form";
import { routes } from "@/lib/navigation";

/** What core-api takes (backend D-291). */
const USES_MAX = 1000;
const DAYS_MAX = 365;

/** A new invite code; the form gives way to the code, which is shown this once. */
export function CreateInviteForm() {
  const t = useTranslations("inviteForm");
  const [created, setCreated] = useState<Schemas["CreatedInviteCode"] | null>(null);
  if (created) return <NewCode created={created} onMore={() => setCreated(null)} />;
  return (
    <ActionForm
      save={async (form) => {
        const result = await createInvite({
          note: text(form, "note"),
          maxUses: number(form, "maxUses") ?? 0,
          expiresInDays: number(form, "expiresInDays") ?? 0,
        });
        if (result.ok) setCreated(result.data);
        return result;
      }}
    >
      {(pending) => (
        <>
          <Field label={t("note")} hint={t("noteHint")}>
            <Input size="md" name="note" required maxLength={200} autoComplete="off" />
          </Field>
          <div className="flex flex-wrap gap-3.5">
            <Field label={t("maxUses")} hint={t("maxUsesHint")} className="flex-[1_1_220px]">
              <Input
                size="md"
                type="number"
                name="maxUses"
                required
                min={1}
                max={USES_MAX}
                defaultValue={1}
              />
            </Field>
            <Field label={t("days")} hint={t("daysHint")} className="flex-[1_1_220px]">
              <Input
                size="md"
                type="number"
                name="expiresInDays"
                required
                min={1}
                max={DAYS_MAX}
                defaultValue={14}
              />
            </Field>
          </div>
          <Button type="submit" loading={pending} className="self-start">
            {t("create")}
          </Button>
        </>
      )}
    </ActionForm>
  );
}

function NewCode({
  created: { code, invite },
  onMore,
}: {
  created: Schemas["CreatedInviteCode"];
  onMore: () => void;
}) {
  const t = useTranslations("inviteForm");
  const panel = useRef<HTMLDivElement>(null);
  // The form that had the focus is gone; the code is read out.
  useEffect(() => panel.current?.focus(), []);
  return (
    <div
      ref={panel}
      tabIndex={-1}
      role="group"
      aria-label={t("created", { note: invite.note })}
      className="flex flex-col gap-3.5 outline-none"
    >
      <p className="text-15 text-green-light m-0">{t("created", { note: invite.note })}</p>
      <div className="flex flex-wrap items-center gap-2.5">
        <code className="border-line-strong bg-base text-18 text-fg rounded-input border px-4 py-3 font-mono wrap-anywhere">
          {code}
        </code>
        <CopyButton
          text={code}
          label={t("copy")}
          copiedLabel={t("copied")}
          size="md"
          shape="rounded"
        />
      </div>
      <p className="text-14 text-warning m-0">{t("once")}</p>
      <p className="text-14 text-muted m-0">{t("how")}</p>
      <div className="flex flex-wrap gap-2.5">
        <Button asChild {...outlineButton}>
          <Link href={routes.invites}>{t("toList")}</Link>
        </Button>
        <Button type="button" {...outlineButton} onClick={onMore}>
          {t("another")}
        </Button>
      </div>
    </div>
  );
}

export function RevokeInvite({ id }: { id: string }) {
  const t = useTranslations("invites");
  return (
    <ActionButton
      run={() => revokeInvite(id)}
      confirm={{ title: t("revokeTitle"), text: t("revokeText"), action: t("revoke") }}
      variant="danger-outline"
    >
      {t("revoke")}
    </ActionButton>
  );
}
