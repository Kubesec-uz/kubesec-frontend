import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { CtfBoard } from "@/components/ctf/ctf-board";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ctf");
  return { title: t("title") };
}

/** Leaderboard.dc.html — /ctf */
export default async function CtfPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  return <CtfBoard tab="board" period={(await searchParams).period} />;
}
