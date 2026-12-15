import type uz from "../messages/uz.json";

declare module "next-intl" {
  interface AppConfig {
    /** Makes a missing or misspelled key a type error. */
    Messages: typeof uz;
  }
}
