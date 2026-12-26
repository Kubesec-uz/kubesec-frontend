import { Badge, Button, Card, SegmentedNav, SegmentedNavLink, Stagger } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ClassCard } from "@/components/classes/class-card";
import { CreateClass } from "@/components/classes/create-class";
import { JoinForm } from "@/components/classes/join-form";
import { LearnerHeader } from "@/components/app/learner-header";
import { EmptyResults } from "@/components/empty-results";
import { getSessionUser } from "@/auth";
import { load, loadOptional } from "@/lib/api";
import { isTeacher } from "@/lib/roles";
import { routes } from "@/lib/routes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("classes");
  return { title: t("title") };
}

type Search = Promise<{ tab?: string }>;

/** Classrooms.dc.html — /classes (`?tab=archive` lists archived classes). */
export default async function ClassesPage({ searchParams }: { searchParams: Search }) {
  const archive = (await searchParams).tab === "archive";
  const [t, tt, user, active, archived, live] = await Promise.all([
    getTranslations("classes"),
    getTranslations("teach"),
    getSessionUser(),
    load((api) => api.GET("/api/v1/me/classes", { params: { query: { archived: false } } })),
    load((api) => api.GET("/api/v1/me/classes", { params: { query: { archived: true } } })),
    loadOptional((api) => api.GET("/api/v1/live", { params: { query: { state: "live" } } })),
  ]);
  const shown = archive ? archived : active;
  const onAir = live?.find((lesson) => lesson.state === "live");

  return (
    <>
      <div className="bg-app-hero">
        <LearnerHeader />
        <section
          aria-labelledby="classes-title"
          className="max-w-page mx-auto box-content flex flex-wrap items-end justify-between gap-4 px-6 pt-6 pb-8"
        >
          <div className="flex flex-col gap-1.5">
            <h1 id="classes-title" className="font-heading text-32 text-fg m-0 font-bold">
              {t("title")}
            </h1>
            <p className="text-16 text-muted m-0">{t("subtitle")}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {/* The board's "Oʻqituvchi rejimi" pill: for teachers, the way into their area. */}
            {isTeacher(user) ? (
              <Button asChild variant="outline" size="md">
                <Link href={routes.teach}>{tt("mode")}</Link>
              </Button>
            ) : null}
            <CreateClass />
          </div>
        </section>
      </div>
      <main className="max-w-page mx-auto box-content flex flex-col gap-6 px-6 pt-2 pb-16">
        {onAir ? (
          <Card tone="danger" className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex min-w-0 flex-wrap items-center gap-3">
              <Badge tone="danger" variant="solid">
                {t("liveNow")}
              </Badge>
              {onAir.viewers ? (
                <span className="text-13 text-muted">{t("viewers", { n: onAir.viewers })}</span>
              ) : null}
              <span className="text-16 text-fg font-semibold">{onAir.title}</span>
              {onAir.className ? (
                <span className="text-14 text-muted">{onAir.className}</span>
              ) : null}
            </div>
            <Button asChild size="md">
              <Link href={routes.liveLesson(onAir.id)}>{t("enter")}</Link>
            </Button>
          </Card>
        ) : null}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section aria-label={t("listLabel")} className="flex min-w-0 flex-col gap-4">
            <SegmentedNav aria-label={t("tabsLabel")} className="self-start">
              <SegmentedNavLink active={!archive}>
                <Link href={routes.classes}>{t("tabs.active", { n: active.length })}</Link>
              </SegmentedNavLink>
              <SegmentedNavLink active={archive}>
                <Link href={`${routes.classes}?tab=archive`}>
                  {t("tabs.archive", { n: archived.length })}
                </Link>
              </SegmentedNavLink>
            </SegmentedNav>
            {shown.length > 0 ? (
              <Stagger when="mount" asChild>
                <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(280px,100%),1fr))] gap-4 p-0">
                  {shown.map((item) => (
                    <li key={item.id} className="flex">
                      <ClassCard item={item} />
                    </li>
                  ))}
                </ul>
              </Stagger>
            ) : (
              <EmptyResults
                title={archive ? t("empty.archive") : t("empty.active")}
                description={archive ? undefined : t("empty.activeText")}
              />
            )}
          </section>
          <Card tone="surface" asChild className="flex flex-col gap-3.5 p-5">
            <aside aria-labelledby="join-title">
              <h2 id="join-title" className="font-heading text-18 text-fg m-0 font-bold">
                {t("join.title")}
              </h2>
              <p className="text-14 text-muted m-0">{t("join.hint")}</p>
              <JoinForm />
            </aside>
          </Card>
        </div>
      </main>
    </>
  );
}
