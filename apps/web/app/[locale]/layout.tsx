import { RouteProgress, Toaster, TooltipProvider } from "@kubesec/ui";
import { fontVariables } from "@kubesec/ui/fonts";
import type { Metadata, Viewport } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FeedbackButton } from "@/components/feedback/feedback-button";
import { pageAlternates, siteUrl } from "@/i18n/metadata";
import { routing } from "@/i18n/routing";
import { UiNavigation } from "@/i18n/ui-navigation";
import { UzbekNumbers } from "@/i18n/uzbek-numbers";
import "../globals.css";

/**
 * The site's title and description in the page's language, its canonical address and the
 * hreflang alternates (uz, ru, en, x-default → uz). Pages set their own title and, where they
 * have one, description.
 */
export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const [t, th] = await Promise.all([getTranslations("common"), getTranslations("home")]);
  return {
    metadataBase: siteUrl(),
    title: { default: t("siteName"), template: `%s — ${t("siteName")}` },
    description: th("lead"),
    alternates: await pageAlternates(locale),
  };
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
        <UzbekNumbers />
        <NextIntlClientProvider>
          <UiNavigation>
            <TooltipProvider>{children}</TooltipProvider>
            <FeedbackButton />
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
