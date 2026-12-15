import { AdminPageHeader } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Panel } from "@/components/panel";
import { CreateUserForm } from "@/components/users/create-user-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("userForm");
  return { title: t("newTitle") };
}

/** /users/new — not designed: "+ Foydalanuvchi qo'shish" with an invitation by e-mail. */
export default async function NewUserPage() {
  const t = await getTranslations("userForm");
  return (
    <>
      <AdminPageHeader title={t("newTitle")} subtitle={t("newText")} />
      <Panel id="new-user" title={t("account")} className="max-w-[720px]">
        <CreateUserForm />
      </Panel>
    </>
  );
}
