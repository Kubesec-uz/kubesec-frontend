import { AdminPageHeader } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { ChallengeImport } from "@/components/ctf/challenge-import";
import { Panel } from "@/components/panel";
import { routes } from "@/lib/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ctf.yaml");
  return { title: t("importTitle") };
}

/** /ctf/challenges/import — a challenge from YAML, validated before it is imported. */
export default async function ImportCtfChallengePage() {
  const [t, tc] = await Promise.all([
    getTranslations("ctf.yaml"),
    getTranslations("ctf.challenge"),
  ]);
  return (
    <>
      <AdminPageHeader
        title={t("importTitle")}
        subtitle={
          <Link href={routes.ctfChallenges} className="hover:text-fg">
            {tc("back")}
          </Link>
        }
      />
      <Panel id="challenge-yaml" title={t("source")}>
        <ChallengeImport />
      </Panel>
    </>
  );
}
