"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { Button, Field, Input } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { FormError } from "@/components/form-error";
import { saveProfile } from "@/lib/actions/account";

/** "Shaxsiy ma'lumotlar". The city and the skills are not in the design, but the profile shows them. */
export function ProfileForm({ me }: { me: Schemas["Me"] }) {
  const t = useTranslations("settings");
  const [result, action, pending] = useActionState(saveProfile, null as ActionResult | null);
  const field = "flex-[1_1_260px]";
  return (
    // The key resets the fields to what the server stored.
    <form action={action} key={JSON.stringify(me)} className="flex flex-col gap-1.5">
      <div className="flex flex-wrap gap-4">
        <Field label={t("fields.name")} className={field}>
          <Input name="name" autoComplete="name" required defaultValue={me.displayName} />
        </Field>
        <Field label={t("fields.email")} hint={t("emailHint")} className={field}>
          <Input type="email" autoComplete="email" readOnly defaultValue={me.email ?? ""} />
        </Field>
      </div>
      <div className="flex flex-wrap gap-4 pt-2.5">
        <Field label={t("fields.role")} className={field}>
          <Input name="role" autoComplete="organization-title" defaultValue={me.headline ?? ""} />
        </Field>
        <Field label={t("fields.github")} className={field}>
          <Input
            name="github"
            autoComplete="off"
            defaultValue={me.githubUsername ? `github.com/${me.githubUsername}` : ""}
          />
        </Field>
      </div>
      <div className="flex flex-wrap gap-4 pt-2.5">
        <Field label={t("fields.city")} className={field}>
          <Input name="city" autoComplete="address-level2" defaultValue={me.city ?? ""} />
        </Field>
        <Field label={t("fields.skills")} hint={t("fields.skillsHint")} className={field}>
          <Input name="skills" autoComplete="off" defaultValue={me.skills.join(", ")} />
        </Field>
      </div>
      <div className="mt-3.5 flex flex-wrap items-center gap-3">
        <Button
          type="submit"
          disabled={pending}
          className="text-14 min-h-11 self-start px-[21px] py-0"
        >
          {t("save")}
        </Button>
        <span role="status" className="text-14 text-green-light">
          {result?.ok && !pending ? t("saved") : null}
        </span>
        <FormError result={result} />
      </div>
    </form>
  );
}
