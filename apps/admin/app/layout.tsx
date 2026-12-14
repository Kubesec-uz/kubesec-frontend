import { TooltipProvider } from "@kubesec/ui";
import { fontVariables } from "@kubesec/ui/fonts";
import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin-nav";
import { mockAdmin } from "@/lib/mock/admin";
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
 * it too, so "Jonli darslar" (Phase 6) keeps the sidebar.
 */
export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  const t = await getTranslations("common");
  const nav = await getTranslations("nav");
  return (
    <html lang={locale} className={fontVariables}>
      <body>
        <NextIntlClientProvider>
          <TooltipProvider>
            <div className="flex min-h-screen flex-col lg:flex-row">
              <AdminNav
                items={sidebarItems.map(({ key, href }) => ({ label: nav(key), href }))}
                homeHref={routes.overview}
                homeLabel={t("home")}
                navLabel={nav("label")}
                badgeLabel={t("badge")}
                user={mockAdmin}
                menu={{ open: t("menuOpen"), close: t("menuClose") }}
              />
              <main className="bg-gradient-glow-page-soft flex min-w-0 flex-1 flex-col gap-[22px] bg-no-repeat px-8 pt-7 pb-14">
                {children}
              </main>
            </div>
          </TooltipProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
