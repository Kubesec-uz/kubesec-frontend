import { AdminPageHeader } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { YoutubeCallback } from "@/components/live/youtube-callback";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("live.youtube");
  return { title: t("title") };
}

type Search = Promise<{ code?: string; state?: string; error?: string }>;

/** /live/youtube/callback — where Google's consent page sends the admin back (D-79). */
export default async function YoutubeCallbackPage({ searchParams }: { searchParams: Search }) {
  const { code, state, error } = await searchParams;
  const t = await getTranslations("live.youtube");
  return (
    <>
      <AdminPageHeader title={t("title")} subtitle={t("subtitle")} />
      <YoutubeCallback code={code ?? null} state={state ?? null} denied={Boolean(error)} />
    </>
  );
}
