import type { Locale } from "@kubesec/i18n";
import type uz from "../messages/uz.json";

declare module "next-intl" {
  interface AppConfig {
    /** `getLocale()` and `useLocale()` return one of the three languages. */
    Locale: Locale;
    /** Makes a missing or misspelled key a type error. */
    Messages: typeof uz;
  }
}
