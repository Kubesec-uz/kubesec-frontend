import type { Schemas } from "@kubesec/api-client";
import { Badge, Card, cn } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { EVENT_STATE_TONE } from "@/lib/ctf";
import { useFormat } from "@/lib/format";
import { routes } from "@/lib/routes";

type EventTimes = Pick<Schemas["EventCard"], "startsAt" | "endsAt" | "freezeAt">;

/** "Rejalashtirilgan", "Davom etmoqda", "Jadval muzlatilgan", "Tugagan". */
export function EventStateBadge({ state }: { state: Schemas["EventState"] }) {
  const t = useTranslations("ctfEvent.states");
  return (
    <Badge tone={EVENT_STATE_TONE[state]} variant="soft" size="md">
      {t(state)}
    </Badge>
  );
}

/**
 * When the event starts, ends and freezes its board. The API's times are UTC; people read them in
 * Tashkent time (`useFormat`), and the list says so.
 */
export function EventTimes({ event, className }: { event: EventTimes; className?: string }) {
  const t = useTranslations("ctfEvent.times");
  const f = useFormat();
  const rows = [
    { key: "starts", at: event.startsAt },
    { key: "ends", at: event.endsAt },
    ...(event.freezeAt ? [{ key: "freeze", at: event.freezeAt } as const] : []),
  ] as const;
  return (
    <dl className={cn("m-0 flex flex-wrap gap-x-7 gap-y-2", className)}>
      {rows.map((row) => (
        <div key={row.key} className="flex flex-col gap-0.5">
          <dt className="text-12 text-subtle">{t(row.key)}</dt>
          <dd className="text-14 text-fg m-0 font-mono">
            <time dateTime={row.at}>{f.dateTime(row.at)}</time>
          </dd>
        </div>
      ))}
      <div className="flex flex-col gap-0.5">
        <dt className="text-12 text-subtle">{t("zoneLabel")}</dt>
        <dd className="text-14 text-muted m-0">{t("zone")}</dd>
      </div>
    </dl>
  );
}

/** "Yakka" or "Jamoaviy", who may join, how many joined. */
export function EventFacts({
  event,
}: {
  event: Pick<Schemas["EventCard"], "mode" | "access" | "participants">;
}) {
  const t = useTranslations("ctfEvent");
  return (
    <ul className="text-13 text-muted m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0">
      <li>{t(`mode.${event.mode}`)}</li>
      <li>{t(`access.${event.access}`)}</li>
      <li>{t("participants", { n: event.participants })}</li>
    </ul>
  );
}

/** The competitions of /ctf/competitions: every published event, each a link to its page. */
export function EventList({ events }: { events: Schemas["EventCard"][] }) {
  const t = useTranslations("ctfEvent");
  return (
    <ul
      aria-label={t("listLabel")}
      className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(340px,100%),1fr))] gap-[18px] p-0"
    >
      {events.map((event) => (
        <li key={event.slug} className="flex">
          <Card
            tone="panel"
            radius="xl"
            asChild
            className="flex min-w-0 flex-1 flex-col gap-3.5 p-5"
          >
            <article aria-labelledby={`event-${event.slug}`}>
              <div className="flex flex-wrap items-start justify-between gap-2.5">
                <h2
                  id={`event-${event.slug}`}
                  className="font-heading text-20 text-fg m-0 min-w-0 font-bold [overflow-wrap:anywhere]"
                >
                  <Link
                    href={routes.ctfEvent(event.slug)}
                    className="hover:text-accent-hover focus-visible:text-accent-hover"
                  >
                    {event.title}
                  </Link>
                </h2>
                <EventStateBadge state={event.state} />
              </div>
              <EventTimes event={event} />
              <div className="mt-auto flex flex-wrap items-center justify-between gap-2.5">
                <EventFacts event={event} />
                {event.joined ? (
                  <Badge tone="green" variant="outline" size="sm">
                    {t("joined")}
                  </Badge>
                ) : null}
              </div>
            </article>
          </Card>
        </li>
      ))}
    </ul>
  );
}
