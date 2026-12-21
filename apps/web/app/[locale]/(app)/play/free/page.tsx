import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PlayEnvironments } from "@/components/play/play-environments";
import { PlayEnvNav } from "@/components/play/play-env-nav";
import { PlayHero } from "@/components/play/play-hero";
import { load } from "@/lib/api";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("play");
  return { title: t("freeTitle") };
}

/** Playgrounds.dc.html — /play/free, "Erkin muhitlar" (it was /play before the lab catalogue). */
export default async function PlayFreePage() {
  const playgrounds = await load((api) => api.GET("/api/v1/labs/playgrounds"));
  return (
    <>
      <PlayHero playgrounds={playgrounds} />
      <main>
        <PlayEnvironments playgrounds={playgrounds} nav={<PlayEnvNav active="all" />} />
      </main>
    </>
  );
}
