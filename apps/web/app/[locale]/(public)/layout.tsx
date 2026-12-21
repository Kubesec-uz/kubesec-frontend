import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

/** Public pages: the one header and the Main footer (agreed). */
export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate min-h-screen">
      <SiteHeader />
      {children}
      <SiteFooter />
    </div>
  );
}
