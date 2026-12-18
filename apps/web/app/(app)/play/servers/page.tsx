import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { EmptyLink, EmptyResults } from "@/components/empty-results";
import { PlayHero } from "@/components/play/play-hero";
import { PlayNotAvailable } from "@/components/play/play-not-available";
import { mocksEnabled } from "@/lib/mocks";
import { routes } from "@/lib/routes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("play");
  return { title: t("serversTitle") };
}

/**
 * /play/servers — "SERVERLARIM". No screen in the design: the Playgrounds hero and strip over
 * the agreed empty state until servers come from the API.
 */
export default async function PlayServersPage() {
  if (!mocksEnabled) return <PlayNotAvailable />;
  const t = await getTranslations("play");
  return (
    <>
      <PlayHero active="servers" />
      <main className="max-w-page mx-auto box-content flex flex-col gap-[22px] px-6 pt-7 pb-16">
        <h2 className="font-heading text-26 text-fg m-0 font-bold">{t("serversTitle")}</h2>
        <EmptyResults action={<EmptyLink href={routes.play}>{t("allTitle")}</EmptyLink>} />
      </main>
    </>
  );
}
