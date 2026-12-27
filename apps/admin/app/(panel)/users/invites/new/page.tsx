import { AdminPageHeader } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Panel } from "@/components/panel";
import { CreateInviteForm } from "@/components/users/invite-code";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("inviteForm");
  return { title: t("title") };
}

/** /users/invites/new (step 22) — not designed: as /users/new. */
export default async function NewInvitePage() {
  const t = await getTranslations("inviteForm");
  return (
    <>
      <AdminPageHeader title={t("title")} subtitle={t("subtitle")} />
      <Panel id="new-invite" title={t("panel")} className="max-w-[720px]">
        <CreateInviteForm />
      </Panel>
    </>
  );
}
