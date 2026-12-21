"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@kubesec/ui";
import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { saveProfileLocale } from "./actions";
import { isLocale, localeNames, locales } from "./config";
import { usePathname, useRouter } from "./navigation";

/**
 * The language switcher in the headers (D-19.14): a menu of "Oʻzbekcha / Русский / English", each
 * name in its own language (`lang`). It keeps the page and its query, and next-intl stores the
 * choice in the NEXT_LOCALE cookie; signed in, it is saved to the profile first.
 */
export function LocaleSwitcher({ signedIn }: { signedIn: boolean }) {
  const locale = useLocale();
  const t = useTranslations("common");
  const pathname = usePathname();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const choose = (next: string) => {
    if (!isLocale(next) || next === locale) return;
    startTransition(async () => {
      if (signedIn) await saveProfileLocale(next);
      router.replace(`${pathname}${window.location.search}`, { locale: next });
    });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger look="chip" aria-busy={pending || undefined}>
        <span className="sr-only">{t("language")}: </span>
        {/* 390px: the code keeps the header's row inside the screen (Russian runs longest). */}
        <span className="sm:hidden">{locale.toUpperCase()}</span>
        <span className="hidden sm:inline">{localeNames[locale]}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[160px]">
        <DropdownMenuRadioGroup value={locale} onValueChange={choose}>
          {locales.map((value) => (
            <DropdownMenuRadioItem key={value} value={value} lang={value}>
              {localeNames[value]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
