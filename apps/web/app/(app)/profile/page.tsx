import {
  ActivityHeatmap,
  Avatar,
  Badge,
  Button,
  Card,
  CertificateCard,
  cn,
  StatTile,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { LearnerHeader } from "@/components/app/learner-header";
import { getLearner } from "@/lib/learner";
import {
  achievements,
  certificates,
  profile,
  profileActivity,
  profileStats,
  type AchievementTone,
} from "@/lib/mock/profile";
import { routes } from "@/lib/navigation";

const TABS = ["overview", "certificates", "badges"] as const;

const TONES: Record<AchievementTone, string> = {
  blue: "bg-accent-soft text-accent",
  green: "bg-success-soft text-green-light",
  warning: "bg-warning-soft text-warning",
  sky: "bg-accent-soft text-accent-hover",
  muted: "bg-card text-subtle",
};

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("profile");
  return { title: t("metaTitle") };
}

/** Profile.dc.html — /profile. The three sections are tabs, as designed. */
export default async function ProfilePage() {
  const [learner, t, tc] = await Promise.all([
    getLearner(),
    getTranslations("profile"),
    getTranslations("certificates"),
  ]);

  return (
    <>
      <div className="bg-app-hero">
        <LearnerHeader />
        <div className="max-w-page mx-auto box-content px-6 pt-6 pb-10">
          <Card
            tone="panel"
            radius="large"
            asChild
            className="flex flex-wrap items-center gap-6 p-7"
          >
            <section aria-labelledby="profile-name">
              <Avatar initials={learner.initials} size={96} />
              <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-2">
                <h1 id="profile-name" className="font-heading text-30 text-fg m-0 font-bold">
                  {profile.name}
                </h1>
                <p className="text-15 text-muted m-0">
                  {profile.role} · {profile.city} · {t("joined", { date: profile.joined })}
                </p>
                <ul
                  aria-label={t("skillsLabel")}
                  className="m-0 flex list-none flex-wrap gap-2 p-0"
                >
                  {profile.skills.map((skill) => (
                    <li key={skill}>
                      <Badge
                        variant="outline"
                        tone="blue"
                        size="md"
                        className="py-[5px] font-mono font-medium"
                      >
                        {skill}
                      </Badge>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Button asChild variant="outline" size="sm" className="px-5 py-3 font-normal">
                  <a href={profile.githubUrl}>{t("github")}</a>
                </Button>
                <Button asChild size="sm">
                  <Link href={routes.settings}>{t("edit")}</Link>
                </Button>
              </div>
            </section>
          </Card>
        </div>
      </div>
      <Tabs defaultValue="overview" variant="nav" size="lg" asChild>
        <main>
          <div className="border-line border-y">
            <TabsList aria-label={t("tabsLabel")} className="max-w-page mx-auto box-content px-6">
              {TABS.map((key) => (
                <TabsTrigger key={key} value={key}>
                  {t(`tabs.${key}`)}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          <div className="max-w-page mx-auto box-content px-6 pt-7 pb-16">
            <TabsContent value="overview" className="flex flex-col gap-6">
              <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3.5">
                {profileStats.map((stat) => (
                  <StatTile
                    key={stat.key}
                    label={t(`stats.${stat.key}`)}
                    value={stat.value}
                    className="p-5"
                  />
                ))}
              </div>
              <Card asChild className="flex flex-col gap-3.5 p-[22px]">
                <section aria-labelledby="profile-activity">
                  <h2
                    id="profile-activity"
                    className="text-12 tracking-8 text-body m-0 font-semibold"
                  >
                    {t("activityTitle")}
                  </h2>
                  <ActivityHeatmap
                    layout="half-year"
                    levels={profileActivity}
                    label={t("activityAlt")}
                  />
                  <p className="text-12 text-subtle m-0">{t("activityHint")}</p>
                </section>
              </Card>
            </TabsContent>
            <TabsContent value="certificates">
              <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(280px,100%),1fr))] gap-4 p-0">
                {certificates.map((cert) => (
                  <li key={cert.title} className="flex">
                    <CertificateCard
                      compact
                      className="flex-1"
                      headingLevel={2}
                      title={cert.title}
                      meta={tc("meta", { id: cert.id, date: cert.date })}
                      verifiedLabel={tc("verified")}
                      actions={
                        <>
                          <a
                            href={cert.pdfUrl}
                            aria-label={`${tc("pdf")}: ${cert.title}`}
                            className="touch-target text-accent hover:text-accent-hover"
                          >
                            {tc("pdf")}
                          </a>
                          <a
                            href={cert.shareUrl}
                            aria-label={`${tc("share")}: ${cert.title}`}
                            className="touch-target text-body hover:text-fg"
                          >
                            {tc("share")}
                          </a>
                        </>
                      }
                    />
                  </li>
                ))}
              </ul>
            </TabsContent>
            <TabsContent value="badges">
              <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(180px,100%),1fr))] gap-3.5 p-0">
                {achievements.map((badge, i) => (
                  <li
                    key={i}
                    className="rounded-card border-line-strong bg-surface flex flex-col items-center gap-2.5 border p-5 text-center"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "font-heading text-18 flex size-14 items-center justify-center rounded-full font-bold",
                        TONES[badge.tone],
                      )}
                    >
                      {badge.glyph}
                    </span>
                    <span className="text-14 text-fg font-semibold">{badge.title}</span>
                    <span className="text-12 text-subtle">{badge.description}</span>
                  </li>
                ))}
              </ul>
            </TabsContent>
          </div>
        </main>
      </Tabs>
    </>
  );
}
