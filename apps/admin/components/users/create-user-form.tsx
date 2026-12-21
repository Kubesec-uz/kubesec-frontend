"use client";

import { isLocale, localeNames, locales } from "@kubesec/i18n";
import { Button, Field, Input } from "@kubesec/ui";
import { useLocale, useTranslations } from "next-intl";
import { ActionForm } from "@/components/forms/action-form";
import { SelectField } from "@/components/forms/select-field";
import { RoleFields, rolesOf } from "@/components/users/role-fields";
import { createUser } from "@/lib/actions/users";
import { text } from "@/lib/form";

export function CreateUserForm() {
  const t = useTranslations("userForm");
  const current = useLocale();
  return (
    <ActionForm
      save={(form) => {
        const locale = text(form, "locale");
        return createUser({
          email: text(form, "email"),
          firstName: text(form, "firstName"),
          lastName: text(form, "lastName"),
          // The invitation e-mail's language and the new profile's (backend: else the admin's).
          locale: isLocale(locale) ? locale : undefined,
          roles: rolesOf(form),
        });
      }}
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
          <SelectField
            name="locale"
            label={t("locale")}
            hint={t("localeHint")}
            options={locales}
            optionLabel={(locale) => localeNames[locale]}
            optionLang={(locale) => locale}
            defaultValue={isLocale(current) ? current : undefined}
          />
          <RoleFields />
          <Button type="submit" loading={pending} className="self-start">
            {t("create")}
          </Button>
        </>
      )}
    </ActionForm>
  );
}
