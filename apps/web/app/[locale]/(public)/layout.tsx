import type { ReactNode } from "react";
import { LocaleOffer } from "@/components/locale-offer";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

/**
 * Public pages: the one header and the Main footer (agreed); signed in, the offer of a language
 * picked on the sign-in page (D-19.50).
 */
export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate min-h-screen">
      <SiteHeader />
      {children}
      <SiteFooter />
      <LocaleOffer />
    </div>
  );
}
