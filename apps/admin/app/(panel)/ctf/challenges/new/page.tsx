import { AdminPageHeader } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { ChallengeSettings } from "@/components/ctf/challenge-settings";
import { Panel } from "@/components/panel";
import { loadCtfTemplates } from "@/lib/ctf-data";
import { routes } from "@/lib/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ctf.challenge");
  return { title: t("newTitle") };
}

/**
 * /ctf/challenges/new — a new challenge starts as a draft with its Uzbek title, its slug and the
 * shared settings; the texts, the flag, the hints and the files follow in its editor.
 */
export default async function NewCtfChallengePage() {
  const [t, templates] = await Promise.all([getTranslations("ctf.challenge"), loadCtfTemplates()]);
  return (
    <>
      <AdminPageHeader
        title={t("newTitle")}
        subtitle={
          <Link href={routes.ctfChallenges} className="hover:text-fg">
            {t("back")}
          </Link>
        }
      />
      <Panel id="challenge-settings" title={t("settings")}>
        <ChallengeSettings templates={templates} />
      </Panel>
    </>
  );
}
