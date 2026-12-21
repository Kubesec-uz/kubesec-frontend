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
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { LearnerHeader } from "@/components/app/learner-header";
import { DotList } from "@/components/content";
import { EmptyLink, EmptyResults } from "@/components/empty-results";
import { getLearner } from "@/lib/learner";
import { halfYearActivity } from "@/lib/activity";
import { load } from "@/lib/api";
import { CONTENT_LANG, contentLang } from "@/lib/content-lang";
import { formatters } from "@/lib/format";
import { routes } from "@/lib/routes";

const TABS = ["overview", "certificates", "badges"] as const;

/** How each achievement looks (the API only knows its code); new ones get the neutral look. */
const BADGES: Record<string, { glyph: string; tone: string }> = {
  "first-lab": { glyph: "1", tone: "bg-accent-soft text-accent" },
  "streak-7": { glyph: "7", tone: "bg-success-soft text-green-light" },
  "first-flag": { glyph: "⚑", tone: "bg-warning-soft text-warning" },
  "first-course": { glyph: "★", tone: "bg-accent-soft text-accent-hover" },
  "first-exam": { glyph: "✓", tone: "bg-success-soft text-green-light" },
};
const LOCKED = { glyph: "?", tone: "bg-card text-subtle" };

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("profile");
  return { title: t("metaTitle") };
}

/** Profile.dc.html — /profile. The three sections are tabs, as designed. */
export default async function ProfilePage() {
  const [learner, me, stats, activity, certificates, achievements, t, tc, te, f] =
    await Promise.all([
      getLearner(),
      load((api) => api.GET("/api/v1/me")),
      load((api) => api.GET("/api/v1/me/stats")),
      halfYearActivity(new Date()),
      load((api) => api.GET("/api/v1/me/certificates")),
      load((api) => api.GET("/api/v1/me/achievements")),
      getTranslations("profile"),
      getTranslations("certificates"),
      getTranslations("empty"),
      getLocale().then(formatters),
    ]);
  // What the learner wrote about themselves is content in Uzbek (D-19.41); `me.locale` is the
  // language of their interface, not of this text.
  const about = [
    me.headline ? <span lang={CONTENT_LANG}>{me.headline}</span> : null,
    me.city ? <span lang={CONTENT_LANG}>{me.city}</span> : null,
    t("joined", { date: f.date(me.joinedAt) }),
  ];
  const tiles = [
    { key: "courses", value: f.number(stats.courses) },
    { key: "labs", value: f.number(stats.labs) },
    { key: "ctf", value: stats.ctfRank == null ? "—" : `#${f.number(stats.ctfRank)}` },
    { key: "kube", value: f.number(stats.kube) },
  ] as const;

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
                  {me.displayName}
                </h1>
                <p className="text-15 text-muted m-0">
                  <DotList items={about} />
                </p>
                <ul
                  aria-label={t("skillsLabel")}
                  className="m-0 flex list-none flex-wrap gap-2 p-0"
                >
                  {me.skills.map((skill) => (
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
                {me.githubUsername ? (
                  <Button asChild variant="outline" size="sm" className="px-5 py-3 font-normal">
                    <a
                      href={`https://github.com/${encodeURIComponent(me.githubUsername)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {t("github")}
                    </a>
                  </Button>
                ) : null}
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
                {tiles.map((stat) => (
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
                  <ActivityHeatmap layout="half-year" levels={activity} label={t("activityAlt")} />
                  <p className="text-12 text-subtle m-0">{t("activityHint")}</p>
                </section>
              </Card>
            </TabsContent>
            <TabsContent value="certificates">
              {certificates.length === 0 ? (
                <EmptyResults
                  title={t("noCertificates")}
                  action={<EmptyLink href={routes.courses}>{te("browseCatalog")}</EmptyLink>}
                />
              ) : null}
              <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(280px,100%),1fr))] gap-4 p-0">
                {certificates.map((cert) => (
                  <li key={cert.id} className="flex">
                    <CertificateCard
                      compact
                      className="flex-1"
                      headingLevel={2}
                      title={<span lang={contentLang(cert)}>{cert.courseTitle}</span>}
                      meta={tc("meta", { id: cert.code, date: f.date(cert.issuedAt) })}
                      verifiedLabel={tc("verified")}
                      actions={
                        <>
                          {cert.pdfUrl ? (
                            <a
                              href={cert.pdfUrl}
                              className="touch-target text-accent hover:text-accent-hover"
                            >
                              {tc("pdf")}
                              <span className="sr-only">
                                : <span lang={contentLang(cert)}>{cert.courseTitle}</span>
                              </span>
                            </a>
                          ) : (
                            <span className="text-subtle">{tc("pdfPending")}</span>
                          )}
                          <Link
                            href={routes.verifyCertificate(cert.code)}
                            className="touch-target text-body hover:text-fg"
                          >
                            {tc("open")}
                            <span className="sr-only">
                              : <span lang={contentLang(cert)}>{cert.courseTitle}</span>
                            </span>
                          </Link>
                        </>
                      }
                    />
                  </li>
                ))}
              </ul>
            </TabsContent>
            <TabsContent value="badges">
              <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(180px,100%),1fr))] gap-3.5 p-0">
                {achievements.map((badge) => {
                  const look = (badge.earnedAt && BADGES[badge.code]) || LOCKED;
                  return (
                    <li
                      key={badge.code}
                      className="rounded-card border-line-strong bg-surface flex flex-col items-center gap-2.5 border p-5 text-center"
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "font-heading text-18 flex size-14 items-center justify-center rounded-full font-bold",
                          look.tone,
                        )}
                      >
                        {look.glyph}
                      </span>
                      <span lang={contentLang(badge)} className="text-14 text-fg font-semibold">
                        {badge.title}
                      </span>
                      <span lang={contentLang(badge)} className="text-12 text-subtle">
                        {badge.description}
                      </span>
                      <span className="text-12 text-subtle font-mono">
                        {badge.earnedAt ? f.date(badge.earnedAt) : t("locked")}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </TabsContent>
          </div>
        </main>
      </Tabs>
    </>
  );
}
