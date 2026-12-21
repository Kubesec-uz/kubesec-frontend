import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { CatalogueBrowser } from "@/components/play/catalogue/catalogue-browser";
import { CatalogueHero } from "@/components/play/catalogue/catalogue-hero";
import { PlayTabs } from "@/components/play/play-tabs";
import { load } from "@/lib/api";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("labsCatalogue");
  return { title: t("metaTitle") };
}

/**
 * /play — "Topshiriqli lablar", the lab catalogue (`GET /labs/catalogue`, backend D-191): the
 * learner's numbers and live session, then the labs by track with filters in the address. The
 * playgrounds moved to /play/free ("Erkin muhitlar").
 */
export default async function PlayPage() {
  const catalogue = await load((api) => api.GET("/api/v1/labs/catalogue"));
  return (
    <>
      <CatalogueHero catalogue={catalogue} />
      <PlayTabs active="labs" />
      <main>
        <CatalogueBrowser catalogue={catalogue} />
      </main>
    </>
  );
}
