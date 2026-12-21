import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { CtfBoard } from "@/components/ctf/ctf-board";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ctf");
  return { title: `${t("tabs.competitions")} · ${t("title")}` };
}

/** /ctf/competitions (header menu "Musobaqalar"): the CTF screen opened on that tab. */
export default function CtfCompetitionsPage() {
  return <CtfBoard tab="competitions" />;
}
