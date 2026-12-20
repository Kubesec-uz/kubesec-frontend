"use client";

import type { Schemas } from "@kubesec/api-client";
import { CheckboxOption } from "@kubesec/ui";
import { useTranslations } from "next-intl";

/** Staff roles; every account also has Keycloak's default role for learners. */
export const ROLES = [
  "kubesec-admin",
  "teacher",
  "content-editor",
  "lab-operator",
  "support",
  "moderator",
] as const satisfies Schemas["Role"][];

export const rolesOf = (form: FormData) =>
  ROLES.filter((role) => form.getAll("roles").includes(role));

export function RoleFields({ selected = [] }: { selected?: Schemas["Role"][] }) {
  const t = useTranslations("userForm");
  return (
    <fieldset className="m-0 flex flex-col gap-1 border-0 p-0">
      <legend className="text-14 text-body mb-2 p-0">{t("roles")}</legend>
      {ROLES.map((role) => (
        <CheckboxOption
          key={role}
          name="roles"
          value={role}
          defaultChecked={selected.includes(role)}
          label={t(`role.${role}`)}
        />
      ))}
    </fieldset>
  );
}
