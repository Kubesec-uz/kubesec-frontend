"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  toast,
} from "@kubesec/ui";
import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { localeNames, locales } from "@/i18n/config";
import { changeLocale } from "@/lib/actions/locale";
import { signOutAction } from "@/lib/actions/session";

/**
 * The user menu at the foot of the sidebar (not in the design; D-19.21): the language, each name
 * in its own language, and signing out. A new language is saved to the profile and the cookie,
 * and the page shows it where it is.
 */
export function AccountMenu() {
  const t = useTranslations("common");
  const te = useTranslations("errors");
  const locale = useLocale();
  const [pending, startTransition] = useTransition();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger look="bare" indicator={false} aria-label={t("accountMenu")}>
        •••
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side="top">
        <DropdownMenuLabel>{t("language")}</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={locale}
          onValueChange={(next) =>
            startTransition(async () => {
              const result = await changeLocale(next);
              if (!result.ok) {
                toast({ tone: "error", title: t("languageFailed"), description: te(result.error) });
              }
            })
          }
        >
          {locales.map((item) => (
            <DropdownMenuRadioItem key={item} value={item} lang={item} disabled={pending}>
              {localeNames[item]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => startTransition(() => signOutAction())}>
          {t("signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
