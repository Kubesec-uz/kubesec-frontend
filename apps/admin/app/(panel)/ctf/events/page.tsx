import { AdminPageHeader, Badge, Button, DataTable, EmptyState } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { CtfNav } from "@/components/ctf/ctf-nav";
import { load } from "@/lib/api";
import { formatsFor } from "@/lib/format";
import { routes } from "@/lib/navigation";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";
import { eventStateTone } from "@/lib/tones";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ctf");
  return { title: t("events.title") };
}

/**
 * /ctf/events — not designed (step 20, D-19.60): every CTF event with its state, which the API
 * derives from the times, and its times in Tashkent time.
 */
export default async function CtfEventsPage() {
  const [events, t, locale] = await Promise.all([
    load((api) => api.GET("/api/v1/admin/ctf/events")),
    getTranslations("ctf"),
    getLocale(),
  ]);
  const f = formatsFor(locale);
  return (
    <>
      <AdminPageHeader
        title={t("events.title")}
        subtitle={t("events.subtitle")}
        actions={
          <Button asChild>
            <Link href={routes.newCtfEvent}>{t("events.add")}</Link>
          </Button>
        }
      />
      <CtfNav active="events" />
      {events.length ? (
        <DataTable
          caption={t("events.table")}
          minWidth={900}
          rows={events}
          rowKey={(row) => row.id}
          columns={[
            {
              key: "title",
              header: t("events.cols.title"),
              className: primaryCell,
              cell: (row) => (
                <span className="flex flex-col gap-0.5">
                  <Link
                    href={routes.ctfEvent(row.id)}
                    lang="uz"
                    className="text-fg hover:text-accent-hover"
                  >
                    {row.title}
                  </Link>
                  <span className="text-13 text-subtle font-mono font-normal">{row.slug}</span>
                </span>
              ),
            },
            {
              key: "state",
              header: t("events.cols.state"),
              cell: (row) => (
                <Badge tone={eventStateTone[row.state]} className={cellBadge}>
                  {t(`states.${row.state}`)}
                </Badge>
              ),
            },
            {
              key: "starts",
              header: t("events.cols.starts"),
              className: `${bodyCell} font-mono`,
              cell: (row) => f.dateTime(row.startsAt),
            },
            {
              key: "ends",
              header: t("events.cols.ends"),
              className: `${bodyCell} font-mono`,
              cell: (row) => f.dateTime(row.endsAt),
            },
            {
              key: "mode",
              header: t("events.cols.mode"),
              className: bodyCell,
              cell: (row) => (
                <span className="flex flex-col gap-0.5">
                  {t(`event.modes.${row.mode}`)}
                  <span className="text-13 text-subtle">{t(`event.accesses.${row.access}`)}</span>
                </span>
              ),
            },
            {
              key: "challenges",
              header: t("events.cols.challenges"),
              align: "right",
              className: `${bodyCell} font-mono`,
              cell: (row) => f.number(row.challenges.length),
            },
            {
              key: "participants",
              header: t("events.cols.participants"),
              align: "right",
              className: `${bodyCell} font-mono`,
              cell: (row) => f.number(row.participants),
            },
            {
              key: "monitor",
              header: t("events.cols.monitor"),
              cell: (row) => (
                <Link
                  href={routes.ctfMonitor(row.id)}
                  aria-label={t("events.monitorName", { name: row.title })}
                  className="text-accent hover:text-accent-hover touch-target text-14 underline underline-offset-2"
                >
                  {t("events.monitor")}
                </Link>
              ),
            },
          ]}
        />
      ) : (
        <EmptyState title={t("events.empty")} />
      )}
      <p className="text-13 text-subtle m-0">{t("event.zone")}</p>
    </>
  );
}
