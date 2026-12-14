import type { ReactNode } from "react";
import { SiteHeader } from "@/components/site-header";

/** Public pages without the footer (checkout), as designed. */
export default function PublicPlainLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate min-h-screen">
      <SiteHeader />
      {children}
    </div>
  );
}
