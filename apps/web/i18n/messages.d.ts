import type uz from "../messages/uz.json";
import type { routing } from "./routing";

declare module "next-intl" {
  interface AppConfig {
    /** `useLocale`, `getLocale` and the navigation APIs know only uz, ru and en. */
    Locale: (typeof routing.locales)[number];
    /** Makes a missing or misspelled key a type error. */
    Messages: typeof uz;
  }
}
