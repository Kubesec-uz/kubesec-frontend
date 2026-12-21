"use client";

import { AdminSidebar, type AdminSidebarProps } from "@kubesec/ui";
import { usePathname } from "next/navigation";
import { AccountMenu } from "@/components/account-menu";
import { activeSection } from "@/lib/navigation";

/** The shared sidebar, with the active item taken from the current path and the user menu. */
export function AdminNav(props: Omit<AdminSidebarProps, "activeHref" | "userAction">) {
  const pathname = usePathname();
  return (
    <AdminSidebar
      {...props}
      activeHref={activeSection(pathname) ?? ""}
      userAction={<AccountMenu />}
    />
  );
}
