import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { NotFoundView } from "@/components/not-found-view";
import { SiteHeader } from "@/components/site-header";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("notFound");
  return { title: t("title") };
}

/** NotFound.dc.html — header, no footer. */
export default function NotFound() {
  return (
    <div className="relative isolate min-h-screen">
      <SiteHeader />
      <NotFoundView />
    </div>
  );
}
