"use client";

import { AdminSidebar, type AdminSidebarProps } from "@kubesec/ui";
import { usePathname } from "next/navigation";
import { activeSection } from "@/lib/navigation";

/** The shared sidebar, with the active item taken from the current path. */
export function AdminNav(props: Omit<AdminSidebarProps, "activeHref">) {
  const pathname = usePathname();
  return <AdminSidebar {...props} activeHref={activeSection(pathname) ?? ""} />;
}
