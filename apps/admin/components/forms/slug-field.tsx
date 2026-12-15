"use client";

import { Field, Input } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { text } from "@/lib/form";

/** The part of the address; it cannot change any more once readers may have the link. */
export function SlugField({ defaultValue, fixed }: { defaultValue?: string; fixed?: boolean }) {
  const t = useTranslations("form");
  return (
    <Field label={t("slug")} hint={fixed ? t("slugFixed") : t("slugHint")}>
      <Input
        size="md"
        name="slug"
        maxLength={120}
        pattern="[a-z0-9]+(-[a-z0-9]+)*"
        title={t("slugHint")}
        defaultValue={defaultValue}
        disabled={fixed}
        autoComplete="off"
      />
    </Field>
  );
}

/** Only a given slug is sent: without one the API makes it from the title. */
export const slugOf = (form: FormData) => {
  const slug = text(form, "slug");
  return slug ? { slug } : {};
};
