"use client";

import { Button, Field, Input } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { ActionForm } from "@/components/forms/action-form";
import { RoleFields, rolesOf } from "@/components/users/role-fields";
import { createUser } from "@/lib/actions/users";
import { text } from "@/lib/form";

export function CreateUserForm() {
  const t = useTranslations("userForm");
  return (
    <ActionForm
      save={(form) =>
        createUser({
          email: text(form, "email"),
          firstName: text(form, "firstName"),
          lastName: text(form, "lastName"),
          roles: rolesOf(form),
        })
      }
    >
      {(pending) => (
        <>
          <Field label={t("email")} hint={t("emailHint")}>
            <Input
              size="md"
              type="email"
              name="email"
              required
              maxLength={254}
              autoComplete="off"
            />
          </Field>
          <div className="flex flex-wrap gap-3.5">
            <Field label={t("firstName")} className="flex-[1_1_220px]">
              <Input size="md" name="firstName" required maxLength={100} autoComplete="off" />
            </Field>
            <Field label={t("lastName")} className="flex-[1_1_220px]">
              <Input size="md" name="lastName" required maxLength={100} autoComplete="off" />
            </Field>
          </div>
          <RoleFields />
          <Button type="submit" disabled={pending} className="self-start">
            {t("create")}
          </Button>
        </>
      )}
    </ActionForm>
  );
}
