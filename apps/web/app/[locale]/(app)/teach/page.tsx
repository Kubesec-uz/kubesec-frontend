import type { Schemas } from "@kubesec/api-client";
import { Badge, Button, Card, ProgressBar, SegmentedNav, SegmentedNavLink } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { inLang } from "@/components/content";
import { TeachersOnly, TeachShell, teacherSession } from "@/components/teach/teach-shell";
import { Link } from "@/i18n/navigation";
import { load } from "@/lib/api";
import { CONTENT_LANG } from "@/lib/content-lang";
import { formatters, type Formatters } from "@/lib/format";
import { routes } from "@/lib/routes";
import { STUCK_DAYS, stateTone, stuckDays } from "@/lib/teach";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("teach");
  return { title: t("title") };
}

type Search = Promise<{ days?: string }>;
type T = Awaited<ReturnType<typeof getTranslations<"teach.home">>>;

const heading = "font-heading text-20 text-fg m-0 font-bold";
const empty = "text-14 text-muted m-0";

/**
 * /teach: the teacher's home (step 21; no design board: the learner's dashboard frame, cards and
 * lists of the class pages). One answer of the API (`GET /teach/home`): my classes, my live
 * lessons, the assignments past their deadline, the students who stopped, my drafts.
 */
export default async function TeachHomePage({ searchParams }: { searchParams: Search }) {
  if (!(await teacherSession())) return <TeachersOnly />;
  const days = stuckDays((await searchParams).days);
  const [tt, t, f, home] = await Promise.all([
    getTranslations("teach"),
    getTranslations("teach.home"),
    getLocale().then(formatters),
    load((api) => api.GET("/api/v1/teach/home", { params: { query: { days } } })),
  ]);

  return (
    <TeachShell active="home" title={tt("title")} subtitle={tt("subtitle")}>
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-8">
          <section aria-labelledby="teach-classes" className="flex flex-col gap-3.5">
            <h2 id="teach-classes" className={heading}>
              {t("classes.title")}
            </h2>
            {home.classes.length === 0 ? (
              <>
                <p className={empty}>{t("classes.empty")}</p>
                <Button asChild variant="outline" size="md" className="self-start">
                  <Link href={routes.classes}>{t("classes.create")}</Link>
                </Button>
              </>
            ) : (
              <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(260px,100%),1fr))] gap-4 p-0">
                {home.classes.map((item) => (
                  <ClassTile key={item.id} item={item} t={t} f={f} />
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="teach-overdue" className="flex flex-col gap-3.5">
            <h2 id="teach-overdue" className={heading}>
              {t("overdue.title")}
            </h2>
            <p className={empty}>{t("overdue.text")}</p>
            {home.toGrade.length === 0 ? (
              <p className="text-14 text-body m-0">{t("overdue.empty")}</p>
            ) : (
              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {home.toGrade.map((item) => (
                  <Overdue key={item.assignment.id} item={item} t={t} f={f} />
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="teach-stuck" className="flex flex-col gap-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="teach-stuck" className={heading}>
                {t("stuck.title")}
              </h2>
              <SegmentedNav aria-label={t("stuck.days")} className="max-w-full">
                {STUCK_DAYS.map((choice) => (
                  <SegmentedNavLink key={choice} active={choice === days}>
                    <Link href={`${routes.teach}?days=${choice}#teach-stuck`} scroll={false}>
                      {t("stuck.option", { n: choice })}
                    </Link>
                  </SegmentedNavLink>
                ))}
              </SegmentedNav>
            </div>
            <p className={empty}>{t("stuck.text", { days })}</p>
            {home.stuck.length === 0 ? (
              <p className="text-14 text-body m-0">{t("stuck.empty")}</p>
            ) : (
              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {home.stuck.map((item) => (
                  <Stuck key={`${item.classId}:${item.student.id}`} item={item} t={t} f={f} />
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="flex min-w-0 flex-col gap-5" aria-label={tt("nav.label")}>
          <Card tone="surface" asChild className="flex flex-col gap-4 p-5">
            <section aria-labelledby="teach-live">
              <h2 id="teach-live" className="font-heading text-18 text-fg m-0 font-bold">
                {t("live.title")}
              </h2>
              <LiveList
                id="teach-live-today"
                title={t("live.today")}
                none={t("live.noneToday")}
                lessons={home.live.today}
                t={t}
                f={f}
              />
              <LiveList
                id="teach-live-upcoming"
                title={t("live.upcoming")}
                none={t("live.noneUpcoming")}
                lessons={home.live.upcoming}
                t={t}
                f={f}
              />
              <Button asChild variant="outline" size="sm" className="self-start">
                <Link href={`${routes.live}#schedule`}>{t("live.schedule")}</Link>
              </Button>
            </section>
          </Card>
          <Card tone="surface" asChild className="flex flex-col gap-3.5 p-5">
            <section aria-labelledby="teach-drafts">
              <h2 id="teach-drafts" className="font-heading text-18 text-fg m-0 font-bold">
                {t("drafts.title")}
              </h2>
              {home.drafts.length === 0 ? (
                <p className={empty}>{t("drafts.empty")}</p>
              ) : (
                <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
                  {home.drafts.map((draft) => (
                    <li
                      key={`${draft.kind}:${draft.id}:${draft.locale}`}
                      data-testid="teach-draft"
                      className="border-line flex flex-col gap-1.5 border-b pb-3.5 last:border-b-0 last:pb-0"
                    >
                      <span className="flex flex-wrap items-center gap-2">
                        <Badge tone={stateTone[draft.state]} size="sm">
                          {tt(`state.${draft.state}`)}
                        </Badge>
                        <span className="text-12 text-subtle">
                          {t(`drafts.${draft.kind}`)} · {draft.locale.toUpperCase()}
                        </span>
                      </span>
                      {draft.kind === "lesson" ? (
                        <Link
                          href={routes.teachLesson(draft.id, draft.locale)}
                          lang={draft.locale}
                          className="text-15 text-fg hover:text-accent-hover touch-target font-semibold wrap-anywhere underline underline-offset-2"
                        >
                          {draft.title}
                        </Link>
                      ) : (
                        // The visual lesson editor of the teacher's area is not built yet: a
                        // visual draft is listed with its state and opens nothing (see
                        // components/teach/visual-lessons.tsx for the slot).
                        <span
                          lang={draft.locale}
                          className="text-15 text-fg font-semibold wrap-anywhere"
                        >
                          {draft.title}
                        </span>
                      )}
                      {draft.courseTitle ? (
                        <span lang={CONTENT_LANG} className="text-13 text-muted">
                          {draft.courseTitle}
                        </span>
                      ) : null}
                      <span className="text-12 text-subtle">
                        {t("drafts.updated", { date: f.dateTime(draft.updatedAt) })}
                      </span>
                      {draft.reviewNote ? (
                        <p className="border-line-warning bg-warning-soft text-14 text-body m-0 flex flex-col gap-0.5 rounded-lg border p-2.5 wrap-anywhere">
                          <span className="text-12 text-warning">{t("drafts.note")}</span>
                          <span lang={CONTENT_LANG}>{draft.reviewNote}</span>
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
              <Button asChild variant="outline" size="sm" className="self-start">
                <Link href={routes.teachContent}>{t("drafts.all")}</Link>
              </Button>
            </section>
          </Card>
        </aside>
      </div>
    </TeachShell>
  );
}

function ClassTile({ item, t, f }: { item: Schemas["TeachClass"]; t: T; f: Formatters }) {
  const next = item.nextLive;
  return (
    <Card asChild tone="surface" className="flex flex-col gap-3 p-5">
      <li data-testid="teach-class">
        <Link
          href={routes.classPage(item.id)}
          lang={CONTENT_LANG}
          className="font-heading text-18 text-fg hover:text-accent-hover touch-target font-bold wrap-anywhere"
        >
          {item.name}
        </Link>
        <span className="text-14 text-muted">{t("classes.students", { n: item.students })}</span>
        <div className="flex flex-col gap-1.5">
          <span className="text-13 text-muted flex items-center justify-between gap-2">
            <span>{t("classes.average")}</span>
            <span className="text-fg font-semibold">{f.percent(item.averageProgress)}</span>
          </span>
          <ProgressBar value={item.averageProgress} label={t("classes.average")} />
        </div>
        <span className="text-13 text-muted">
          {next
            ? next.state === "live"
              ? t("classes.onAir")
              : t("classes.nextLive", { date: f.dateTime(next.startsAt) })
            : t("classes.noLive")}
        </span>
      </li>
    </Card>
  );
}

function LiveList({
  id,
  title,
  none,
  lessons,
  t,
  f,
}: {
  id: string;
  title: string;
  none: string;
  lessons: Schemas["TeachLiveLesson"][];
  t: T;
  f: Formatters;
}) {
  return (
    <div className="flex flex-col gap-2.5">
      <h3 id={id} className="text-13 text-subtle m-0 font-semibold tracking-wide uppercase">
        {title}
      </h3>
      {lessons.length === 0 ? (
        <p className={empty}>{none}</p>
      ) : (
        <ul aria-labelledby={id} className="m-0 flex list-none flex-col gap-3 p-0">
          {lessons.map((lesson) => (
            <li key={lesson.id} data-testid="teach-live" className="flex flex-col gap-1.5">
              <span className="flex flex-wrap items-center gap-2">
                {lesson.state === "live" ? (
                  <Badge tone="danger" variant="solid" size="sm">
                    {t("live.onAir")}
                  </Badge>
                ) : null}
                <span lang={CONTENT_LANG} className="text-15 text-fg font-semibold wrap-anywhere">
                  {lesson.title}
                </span>
              </span>
              <span className="text-13 text-muted">
                {f.dateTime(lesson.startsAt)} · {t("live.minutes", { n: lesson.durationMin })}
                {" · "}
                {lesson.className ? (
                  <span lang={CONTENT_LANG}>{lesson.className}</span>
                ) : (
                  t("live.open")
                )}
              </span>
              <Button asChild size="sm" variant="outline" className="self-start">
                <Link
                  href={routes.studio(lesson.id)}
                  aria-label={t("live.studioFor", { title: lesson.title })}
                >
                  {t("live.studio")}
                </Link>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Overdue({ item, t, f }: { item: Schemas["TeachOverdue"]; t: T; f: Formatters }) {
  const { assignment } = item;
  return (
    <Card asChild tone="surface" className="flex flex-col gap-2 p-4">
      <li data-testid="teach-overdue-item">
        <span className="flex flex-wrap items-baseline justify-between gap-2">
          <span lang={CONTENT_LANG} className="text-15 text-fg font-semibold wrap-anywhere">
            {assignment.title ?? <span lang={undefined}>{t("overdue.deleted")}</span>}
          </span>
          <Link
            href={routes.classPage(item.classId)}
            lang={CONTENT_LANG}
            className="text-13 text-accent hover:text-accent-hover touch-target underline underline-offset-2"
          >
            {item.className}
          </Link>
        </span>
        <span className="text-13 text-muted">
          {assignment.dueAt ? t("overdue.due", { date: f.dateTime(assignment.dueAt) }) : null}
          {" · "}
          {t(item.allowLate ? "overdue.late" : "overdue.noLate")}
        </span>
        <span className="text-14 text-warning">
          {t("overdue.missing", { n: item.missing.length, total: item.students })}
        </span>
        <ul aria-label={t("overdue.names")} className="m-0 flex list-none flex-wrap gap-2 p-0">
          {item.missing.map((student) => (
            <li key={student.id}>
              <Link
                href={routes.classStudent(item.classId, student.id)}
                className="border-line-strong text-13 text-body hover:text-fg inline-flex min-h-11 items-center rounded-full border px-3.5"
              >
                {student.name ? (
                  <span lang={CONTENT_LANG}>{student.name}</span>
                ) : (
                  t("overdue.unnamed")
                )}
              </Link>
            </li>
          ))}
        </ul>
      </li>
    </Card>
  );
}

function Stuck({ item, t, f }: { item: Schemas["TeachStuck"]; t: T; f: Formatters }) {
  const name = item.student.name;
  return (
    <Card asChild tone="surface" className="flex flex-wrap items-center gap-3 p-4">
      <li data-testid="teach-stuck-item">
        <div className="flex min-w-0 flex-1 basis-60 flex-col gap-1">
          <span className="text-15 text-fg font-semibold wrap-anywhere">
            {name ? <span lang={CONTENT_LANG}>{name}</span> : t("overdue.unnamed")}
            <span className="text-13 text-muted font-normal">
              {" · "}
              <span lang={CONTENT_LANG}>{item.className}</span>
            </span>
          </span>
          <span className="text-13 text-warning">{t("stuck.idle", { n: item.daysIdle })}</span>
          <span className="text-13 text-muted">
            {item.lastActivityAt
              ? t("stuck.last", { date: f.date(item.lastActivityAt) })
              : t("stuck.never")}
          </span>
          {item.assignment?.title ? (
            <span className="text-13 text-muted wrap-anywhere">
              {t.rich("stuck.assignment", { title: item.assignment.title, content: inLang() })}
            </span>
          ) : null}
        </div>
        <Button asChild variant="outline" size="sm">
          <Link
            href={routes.classStudent(item.classId, item.student.id)}
            aria-label={t("stuck.openFor", { name: name ?? t("overdue.unnamed") })}
          >
            {t("stuck.open")}
          </Link>
        </Button>
      </li>
    </Card>
  );
}
