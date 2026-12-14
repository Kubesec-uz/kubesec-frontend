import { AdminPageHeader, Button } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { UsersTable } from "@/components/users/users-table";
import { missingTarget } from "@/lib/mock/targets";
import { adminUsers } from "@/lib/mock/users";
import { outlineButton } from "@/lib/buttons";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("users");
  return { title: t("title") };
}

/** AdminUsers.dc.html — /users. Export and "add user" are `#` until the API exists. */
export default async function UsersPage() {
  const t = await getTranslations("users");
  return (
    <>
      <AdminPageHeader
        title={t("title")}
        subtitle={t("count")}
        actions={
          <>
            <Button asChild {...outlineButton}>
              <a href={missingTarget}>{t("export")}</a>
            </Button>
            <Button asChild>
              <a href={missingTarget}>{t("add")}</a>
            </Button>
          </>
        }
      />
      <UsersTable users={adminUsers} />
    </>
  );
}
