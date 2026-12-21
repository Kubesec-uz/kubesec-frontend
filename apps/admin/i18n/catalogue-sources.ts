/**
 * The interface catalogues that "Tarjimalar" counts (D-19.25). `scripts/catalogue-stats.ts` reads
 * them when the admin is built; `dir` is relative to the repository root. A new source needs:
 * an entry here, its label under `translations.catalogues` in messages/uz.json, and its files in
 * `turbo.json`'s build inputs (so a cached build sees a changed catalogue).
 *
 * - `json`: `<dir>/uz.json`, `ru.json`, `en.json` (next-intl catalogues);
 * - `sign-in`: every text the sign-in pages can show (`pageTexts()` in
 *   apps/auth-theme/scripts/texts.ts: the base sets, then the theme's own texts);
 * - `properties`: `<dir>/messages_uz.properties`, `_ru`, `_en` (the sign-in e-mails' theme).
 */
export type CatalogueSource = {
  id: "web" | "admin" | "signIn" | "email";
  kind: "json" | "sign-in" | "properties";
  dir: string;
};

export const CATALOGUE_SOURCES: CatalogueSource[] = [
  { id: "web", kind: "json", dir: "apps/web/messages" },
  { id: "admin", kind: "json", dir: "apps/admin/messages" },
  { id: "signIn", kind: "sign-in", dir: "apps/auth-theme/src/login" },
  { id: "email", kind: "properties", dir: "apps/auth-theme/src/email/messages" },
];
