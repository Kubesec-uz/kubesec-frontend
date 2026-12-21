import { RouteProgress, Toaster, TooltipProvider } from "@kubesec/ui";
import { fontVariables } from "@kubesec/ui/fonts";
import type { Metadata, Viewport } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { routing } from "@/i18n/routing";
import { UiNavigation } from "@/i18n/ui-navigation";
import "../globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("common");
  return { title: { default: t("siteName"), template: `%s — ${t("siteName")}` } };
}

/** uz, ru and en; any other first segment is the not-found page (next-intl routing setup). */
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

/** Every page depends on the visitor's session and on run-time settings (KUBESEC_API_URL). */
export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  themeColor: "#07090F",
  colorScheme: "dark",
};

/** The root layout: one per language, `<html lang>` from the address (WCAG 3.1.1). */
export default async function RootLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations("common");
  return (
    <html lang={locale} className={fontVariables}>
      <body>
        <NextIntlClientProvider>
          <UiNavigation>
            <TooltipProvider>{children}</TooltipProvider>
            <Toaster label={t("toasts")} closeLabel={t("close")} />
            <Suspense fallback={null}>
              <RouteProgress />
            </Suspense>
          </UiNavigation>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
