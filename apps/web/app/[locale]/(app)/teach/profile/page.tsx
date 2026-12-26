import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Panel } from "@/components/teach/panel";
import { ProfileForm } from "@/components/teach/profile-form";
import { TeachersOnly, TeachShell, teacherSession } from "@/components/teach/teach-shell";
import { siteUrl } from "@/i18n/metadata";
import { load } from "@/lib/api";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("teach.profile");
  return { title: t("title") };
}

/**
 * /teach/profile: what a teacher shows about themselves on `/teachers/<slug>` (backend D-259).
 * The page is opt-in; an administrator can take it down, and the form then says so. Not designed.
 */
export default async function TeachProfilePage() {
  if (!(await teacherSession())) return <TeachersOnly />;
  const [t, profile] = await Promise.all([
    getTranslations("teach.profile"),
    load((api) => api.GET("/api/v1/teach/profile")),
  ]);
  return (
    <TeachShell active="profile" title={t("title")} subtitle={t("subtitle")}>
      {profile.hiddenByAdmin ? (
        <div
          role="note"
          data-testid="profile-hidden"
          className="border-line-warning bg-warning-soft flex flex-col gap-1 rounded-lg border p-4"
        >
          <span className="text-15 text-warning font-semibold">{t("hidden.title")}</span>
          <span className="text-14 text-body">{t("hidden.text")}</span>
        </div>
      ) : null}
      {/* Named like the page: the heading above is the landmark. */}
      <Panel id="teacher-profile" title={t("title")} region={false}>
        <ProfileForm profile={profile} origin={siteUrl().origin} />
      </Panel>
    </TeachShell>
  );
}
