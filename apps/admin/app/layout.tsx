import { AdminPageHeader, TooltipProvider } from "@kubesec/ui";
import { fontVariables } from "@kubesec/ui/fonts";
import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin-nav";
import { getAdmin } from "@/lib/admin";
import { routes, sidebarItems } from "@/lib/navigation";
import "./globals.css";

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

/**
 * Every admin screen: the sidebar and the page column (Admin*.dc.html). The column has the soft
 * blue glow, 28/32/56 padding and a 22px gap between blocks. The not-found page renders inside
 * it too, so "Jonli darslar" (Phase 6) keeps the sidebar. Signed-in users without the admin role
 * see a no-access notice instead (not in the design).
 */
export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  const t = await getTranslations("common");
  const nav = await getTranslations("nav");
  const admin = await getAdmin();
  return (
    <html lang={locale} className={fontVariables}>
      <body>
        <NextIntlClientProvider>
          <TooltipProvider>
            {admin ? (
              <div className="flex min-h-screen flex-col lg:flex-row">
                <AdminNav
                  items={sidebarItems.map(({ key, href }) => ({ label: nav(key), href }))}
                  homeHref={routes.overview}
                  homeLabel={t("logoHome")}
                  navLabel={nav("label")}
                  badgeLabel={t("badge")}
                  user={admin}
                  menu={{ open: t("menuOpen"), close: t("menuClose") }}
                />
                <main className="bg-gradient-glow-page-soft flex min-w-0 flex-1 flex-col gap-[22px] bg-no-repeat px-8 pt-7 pb-14">
                  {children}
                </main>
              </div>
            ) : (
              <main className="bg-gradient-glow-page-soft min-h-screen bg-no-repeat px-8 pt-7 pb-14">
                <AdminPageHeader title={t("forbiddenTitle")} subtitle={t("forbiddenText")} />
              </main>
            )}
          </TooltipProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
