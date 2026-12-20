import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PlayEnvironments } from "@/components/play/play-environments";
import { PlayHero } from "@/components/play/play-hero";
import { load } from "@/lib/api";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("nav");
  return { title: t("practice") };
}

/** Playgrounds.dc.html — /play: the playgrounds of `GET /labs/playgrounds`. */
export default async function PlayPage() {
  const playgrounds = await load((api) => api.GET("/api/v1/labs/playgrounds"));
  return (
    <>
      <PlayHero active="labs" playgrounds={playgrounds} />
      <main>
        <PlayEnvironments playgrounds={playgrounds} />
      </main>
    </>
  );
}
