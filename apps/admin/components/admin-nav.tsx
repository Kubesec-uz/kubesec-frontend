"use client";

import { AdminSidebar, type AdminSidebarProps } from "@kubesec/ui";
import { usePathname } from "next/navigation";
import { signOutAction } from "@/lib/actions/session";
import { activeSection } from "@/lib/navigation";

/** The shared sidebar, with the active item taken from the current path and a sign-out button. */
export function AdminNav({
  signOutLabel,
  ...props
}: Omit<AdminSidebarProps, "activeHref" | "userAction"> & { signOutLabel: string }) {
  const pathname = usePathname();
  return (
    <AdminSidebar
      {...props}
      activeHref={activeSection(pathname) ?? ""}
      userAction={
        <form action={signOutAction}>
          <button type="submit" className="touch-target text-13 text-subtle hover:text-fg">
            {signOutLabel}
          </button>
        </form>
      }
    />
  );
}
