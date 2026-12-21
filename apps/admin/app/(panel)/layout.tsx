import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin-nav";
import { getAdmin } from "@/lib/admin";
import { routes, sidebarItems } from "@/lib/navigation";

/**
 * Every admin screen: the sidebar and the page column (Admin*.dc.html). The column has the soft
 * blue glow, 28/32/56 padding and a 22px gap between blocks.
 */
export default async function PanelLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations("common");
  const nav = await getTranslations("nav");
  const admin = await getAdmin();
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <AdminNav
        items={sidebarItems.map(({ key, href }) => ({ label: nav(key), href }))}
        homeHref={routes.overview}
        homeLabel={t("logoHome")}
        navLabel={nav("label")}
        badgeLabel={t("badge")}
        user={{ ...admin, name: <span lang="uz">{admin.name}</span>, role: t("role") }}
        menu={{ open: t("menuOpen"), close: t("menuClose") }}
      />
      <main className="bg-gradient-glow-page-soft flex min-w-0 flex-1 flex-col gap-[22px] bg-no-repeat px-8 pt-7 pb-14">
        {children}
      </main>
    </div>
  );
}
