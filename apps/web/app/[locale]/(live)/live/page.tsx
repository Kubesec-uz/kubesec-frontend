import { Badge, Button, Card, SegmentedNav, SegmentedNavLink, Stagger } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getSessionUser } from "@/auth";
import { DotList } from "@/components/content";
import { LiveHeader } from "@/components/live-header";
import { EmptyResults } from "@/components/empty-results";
import { ReminderButton } from "@/components/live/reminder-button";
import { ScheduleForm } from "@/components/live/schedule-form";
import { load, loadOptional } from "@/lib/api";
import { canHostLive } from "@/lib/roles";
import { contentLang } from "@/lib/content-lang";
import { formatters } from "@/lib/format";
import { groupByDay, onAir, type Lesson } from "@/lib/live";
import { routes } from "@/lib/routes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("live");
  return { title: t("title") };
}

type Search = Promise<{ tab?: string; class?: string }>;

/** LiveSchedule.dc.html — /live (`?tab=recordings`). */
export default async function LivePage({ searchParams }: { searchParams: Search }) {
  const { tab, class: classId } = await searchParams;
  const recordings = tab === "recordings";
  const [t, f, user, upcoming, past, now] = await Promise.all([
    getTranslations("live"),
    getLocale().then(formatters),
    getSessionUser(),
    load((api) => api.GET("/api/v1/live", { params: { query: {} } })),
    recordings
      ? load((api) => api.GET("/api/v1/live", { params: { query: { state: "recording_ready" } } }))
      : [],
    Promise.resolve(new Date()),
  ]);
  const [classes, providers, settings] = user
    ? await Promise.all([
        loadOptional((api) =>
          api.GET("/api/v1/me/classes", { params: { query: { archived: false } } }),
        ),
        loadOptional((api) => api.GET("/api/v1/live/providers")),
        canHostLive(user) ? loadOptional((api) => api.GET("/api/v1/live/settings")) : null,
      ])
    : [null, null, null];
  const teaching = (classes ?? []).filter(({ role }) => role === "teacher");
  const available = (providers ?? [])
    .filter(({ available }) => available)
    .map(({ provider }) => provider);
  const current = onAir(upcoming);
  const days = groupByDay(
    upcoming.filter(({ state }) => state === "scheduled"),
    now,
  );

  return (
    <>
      <div className="bg-app-hero">
        <LiveHeader />
        <section
          aria-labelledby="live-title"
          className="max-w-page mx-auto box-content flex flex-col gap-1.5 px-6 pt-6 pb-8"
        >
          <h1 id="live-title" className="font-heading text-32 text-fg m-0 font-bold">
            {t("title")}
          </h1>
          <p className="text-16 text-muted m-0">{t("subtitle")}</p>
        </section>
      </div>
      <main className="max-w-page mx-auto box-content flex flex-col gap-6 px-6 pt-2 pb-16">
        {current ? (
          <Card tone="danger" className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex min-w-0 flex-col gap-1.5">
              <span className="flex items-center gap-3">
                <Badge tone="danger" variant="solid">
                  {t("nowLive")}
                </Badge>
                {current.viewers ? (
                  <span className="text-13 text-muted">{t("viewers", { n: current.viewers })}</span>
                ) : null}
              </span>
              <span lang={contentLang(current)} className="font-heading text-22 text-fg font-bold">
                {current.title}
              </span>
              <span className="text-14 text-muted">
                <DotList
                  items={[
                    current.className ? (
                      <span lang={contentLang(current)}>{current.className}</span>
                    ) : null,
                    current.teacherName,
                  ]}
                />
              </span>
            </div>
            <Button asChild>
              <Link href={routes.liveLesson(current.id)}>{t("watch")}</Link>
            </Button>
          </Card>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedNav aria-label={t("tabsLabel")}>
            <SegmentedNavLink active={!recordings}>
              <Link href={routes.live}>{t("tabs.upcoming")}</Link>
            </SegmentedNavLink>
            <SegmentedNavLink active={recordings}>
              <Link href={`${routes.live}?tab=recordings`}>{t("tabs.recordings")}</Link>
            </SegmentedNavLink>
          </SegmentedNav>
          <p className="text-13 text-subtle m-0">{t("zone")}</p>
        </div>
        {recordings ? (
          past.length > 0 ? (
            <Stagger when="mount" asChild>
              <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(260px,100%),1fr))] gap-4 p-0">
                {past.map((lesson) => (
                  <Card key={lesson.id} asChild tone="surface" lift className="flex">
                    <li>
                      <Link
                        href={routes.liveLesson(lesson.id)}
                        className="flex w-full flex-col gap-1.5 p-5"
                      >
                        <span className="text-12 text-subtle">{f.date(lesson.startsAt)}</span>
                        <span lang={contentLang(lesson)} className="text-15 text-fg font-semibold">
                          {lesson.title}
                        </span>
                        <span lang={contentLang(lesson)} className="text-13 text-muted">
                          {lesson.className ?? lesson.teacherName}
                        </span>
                      </Link>
                    </li>
                  </Card>
                ))}
              </ul>
            </Stagger>
          ) : (
            <EmptyResults title={t("noRecordings")} />
          )
        ) : days.length > 0 ? (
          <div className="flex flex-col gap-6">
            {days.map((group) => (
              <section
                key={group.day}
                aria-labelledby={`day-${group.day}`}
                className="flex flex-col gap-3"
              >
                <h2
                  id={`day-${group.day}`}
                  className="text-13 tracking-8 text-subtle m-0 font-semibold"
                >
                  {group.relative ? `${t(`day.${group.relative}`)} · ` : ""}
                  {f.date(group.items[0]!.startsAt)}
                </h2>
                <ul className="m-0 flex list-none flex-col gap-3 p-0">
                  {group.items.map((lesson) => (
                    <UpcomingRow key={lesson.id} lesson={lesson} signedIn={Boolean(user)} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        ) : (
          <EmptyResults title={t("noUpcoming")} />
        )}
        {teaching.length > 0 && available.length > 0 ? (
          <Card tone="surface" asChild className="flex max-w-[640px] flex-col gap-3.5 p-6">
            <section id="schedule" aria-labelledby="schedule-title">
              <h2 id="schedule-title" className="font-heading text-20 text-fg m-0 font-bold">
                {t("schedule.heading")}
              </h2>
              <ScheduleForm
                classes={teaching}
                providers={available}
                classId={classId}
                videoAfterLesson={settings?.videoAfterLesson ?? null}
              />
            </section>
          </Card>
        ) : null}
      </main>
    </>
  );
}

async function UpcomingRow({ lesson, signedIn }: { lesson: Lesson; signedIn: boolean }) {
  const [t, f] = await Promise.all([getTranslations("live"), getLocale().then(formatters)]);
  const lang = contentLang(lesson);
  return (
    <Card asChild tone="surface" className="flex flex-wrap items-center gap-4 p-4">
      <li>
        <span className="font-heading text-20 text-fg w-16 shrink-0 font-bold tabular-nums">
          {f.time(lesson.startsAt)}
        </span>
        <div className="flex min-w-0 flex-1 basis-56 flex-col gap-0.5">
          <Link
            href={routes.liveLesson(lesson.id)}
            lang={lang}
            className="text-15 text-fg font-semibold"
          >
            {lesson.title}
          </Link>
          <span className="text-13 text-muted">
            <DotList
              items={[
                lesson.className ? <span lang={lang}>{lesson.className}</span> : null,
                lesson.teacherName,
                t("minutes", { n: lesson.durationMin }),
              ]}
            />
          </span>
        </div>
        {lesson.viewer.canWatch ? (
          <ReminderButton
            lessonId={lesson.id}
            initial={lesson.viewer.reminder}
            signedIn={signedIn}
            next={routes.live}
          />
        ) : (
          <Badge tone="muted" variant="soft" size="sm">
            {t("classOnly")}
          </Badge>
        )}
      </li>
    </Card>
  );
}
