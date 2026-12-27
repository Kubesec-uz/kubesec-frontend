import { fontVariables } from "@kubesec/ui/fonts";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { defaultLocale } from "@/i18n/config";
import "./globals.css";

/** Rendered per request: its scripts need the nonce of the request's policy (D-19.90). */
export const dynamic = "force-dynamic";

/**
 * The 404 for addresses outside the languages' routes (`/api/…`, files, an unknown first segment
 * the proxy does not see). They have no language, so the page is Uzbek. Next.js
 * `global-not-found.js`, as next-intl's error-files docs advise for a `[locale]` root layout.
 */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: defaultLocale, namespace: "notFound" });
  return { title: t("title") };
}

export default async function GlobalNotFound() {
  const t = await getTranslations({ locale: defaultLocale, namespace: "notFound" });
  return (
    <html lang={defaultLocale} className={fontVariables}>
      <body>
        <main className="flex min-h-screen flex-col items-center justify-center gap-5 px-6 py-24 text-center">
          <span className="font-heading text-120 text-accent leading-none font-bold">
            {t("code")}
          </span>
          <h1 className="font-heading text-36 text-fg m-0 font-bold">{t("title")}</h1>
          <p className="text-17 text-muted m-0 leading-[1.6]">{t("text")}</p>
          {/* A full load: "/" goes to the visitor's language (proxy.ts). */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- outside the app's router */}
          <a href="/" className="text-17 text-accent underline">
            {t("home")}
          </a>
        </main>
      </body>
    </html>
  );
}
