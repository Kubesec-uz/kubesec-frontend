import { RouteProgress, Toaster, TooltipProvider } from "@kubesec/ui";
import { fontVariables } from "@kubesec/ui/fonts";
import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense, type ReactNode } from "react";
import { UzbekNumbers } from "@/i18n/uzbek-numbers";
import "./globals.css";

/** Every page depends on the session, and the API's address is only known at run time. */
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("common");
  return {
    title: { default: t("siteName"), template: `%s — ${t("siteName")}` },
    robots: { index: false, follow: false },
  };
}

export const viewport: Viewport = {
  themeColor: "#07090F",
  colorScheme: "dark",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  const t = await getTranslations("common");
  return (
    <html lang={locale} className={fontVariables}>
      <body>
        <UzbekNumbers />
        <NextIntlClientProvider>
          <TooltipProvider>{children}</TooltipProvider>
          <Toaster label={t("toasts")} closeLabel={t("close")} />
          <Suspense fallback={null}>
            <RouteProgress />
          </Suspense>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
