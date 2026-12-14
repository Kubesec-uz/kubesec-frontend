import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PlayEnvironments } from "@/components/play/play-environments";
import { PlayHero, playLabHref } from "@/components/play/play-hero";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("nav");
  return { title: t("practice") };
}

/** Playgrounds.dc.html — /play */
export default function PlayPage() {
  return (
    <>
      <PlayHero active="labs" />
      <main>
        <PlayEnvironments labHref={playLabHref} />
      </main>
    </>
  );
}
