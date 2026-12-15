import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PlayEnvironments } from "@/components/play/play-environments";
import { PlayHero, playLabHref } from "@/components/play/play-hero";
import { PlayNotAvailable } from "@/components/play/play-not-available";
import { mocksEnabled } from "@/lib/mocks";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("nav");
  return { title: t("practice") };
}

/** Playgrounds.dc.html — /play. A sample until the lab orchestrator exists (lib/mocks.ts). */
export default function PlayPage() {
  if (!mocksEnabled) return <PlayNotAvailable />;
  return (
    <>
      <PlayHero active="labs" />
      <main>
        <PlayEnvironments labHref={playLabHref} />
      </main>
    </>
  );
}
