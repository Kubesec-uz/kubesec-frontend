import { Button, EmptyState } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations, getLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { redirect } from "@/i18n/navigation";
import { getSessionUser } from "@/auth";
import { LearnerHeader } from "@/components/app/learner-header";
import { NoAccessView } from "@/components/no-access-view";
import { load } from "@/lib/api";
import { onAir } from "@/lib/live";
import { canHostLive } from "@/lib/roles";
import { loginHref, routes } from "@/lib/routes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("studio");
  return { title: t("title") };
}

/**
 * /live/studio — the teacher's way into the studio, which belongs to one lesson
 * (`/live/[id]/studio`): the lesson on air, else the next one planned. Before this page existed
 * the address reached /live/[id] with the id "studio" and crashed. Signed out: the sign-in
 * screen (also in the proxy). A learner gets a page saying the studio is for teachers.
 */
export default async function StudioEntryPage() {
  const user = await getSessionUser();
  if (!user) redirect({ href: loginHref(routes.liveStudio), locale: await getLocale() });
  const t = await getTranslations("studio");
  if (!canHostLive(user)) {
    return (
      <>
        <LearnerHeader />
        <NoAccessView
          text={t("learnersOnly")}
          next={{ href: routes.live, label: t("toSchedule") }}
        />
      </>
    );
  }
  // The caller's own lessons, from yesterday to a month ahead, earliest first.
  const mine = await load((api) => api.GET("/api/v1/live", { params: { query: { mine: true } } }));
  const lesson = onAir(mine) ?? mine.find(({ state }) => state === "scheduled");
  if (lesson) redirect({ href: routes.studio(lesson.id), locale: await getLocale() });
  return (
    <>
      <div className="bg-app-hero">
        <LearnerHeader />
        <section
          aria-labelledby="studio-title"
          className="max-w-page mx-auto box-content flex flex-col gap-1.5 px-6 pt-6 pb-8"
        >
          <h1 id="studio-title" className="font-heading text-32 text-fg m-0 font-bold">
            {t("title")}
          </h1>
        </section>
      </div>
      <main className="max-w-page mx-auto box-content px-6 pt-2 pb-16">
        <EmptyState
          command="kubectl get live --mine"
          title={t("none")}
          description={t("noneText")}
          action={
            <Button asChild size="md">
              <Link href={`${routes.live}#schedule`}>{t("schedule")}</Link>
            </Button>
          }
        />
      </main>
    </>
  );
}
