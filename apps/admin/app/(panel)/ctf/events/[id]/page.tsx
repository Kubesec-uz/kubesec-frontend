import { AdminPageHeader } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { EventForm } from "@/components/ctf/event-form";
import { EventChallenges, EventPublish } from "@/components/ctf/event-parts";
import { Panel } from "@/components/panel";
import { load } from "@/lib/api";
import { loadCtfEvent } from "@/lib/ctf-data";
import { routes } from "@/lib/navigation";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const event = await loadCtfEvent((await params).id);
  return { title: event.title };
}

/**
 * /ctf/events/[id] — the editor of an event (step 20, D-19.60): its settings with the times in
 * Tashkent time, its challenges in order, publishing, and the invite code of an `invite` event.
 */
export default async function CtfEventPage({ params }: { params: Params }) {
  const [event, challenges, t] = await Promise.all([
    loadCtfEvent((await params).id),
    load((api) => api.GET("/api/v1/admin/ctf/challenges")),
    getTranslations("ctf.event"),
  ]);
  return (
    <>
      <AdminPageHeader
        title={<span lang="uz">{event.title}</span>}
        subtitle={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Link href={routes.ctfEvents} className="hover:text-fg">
              {t("back")}
            </Link>
            <span className="font-mono">{event.slug}</span>
          </span>
        }
      />
      <div className="flex flex-wrap items-start gap-[18px]">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-[18px]">
          <Panel id="event-settings" title={t("settings")}>
            <EventForm event={event} />
          </Panel>
          <Panel id="event-challenges" title={t("challenges")}>
            <EventChallenges
              event={event}
              all={challenges.map(({ id, title, slug, status, category }) => ({
                id,
                title,
                slug,
                status,
                category,
              }))}
            />
          </Panel>
        </div>
        <Panel id="event-publish" title={t("publishTitle")} className="min-w-0 flex-[1_1_340px]">
          <EventPublish event={event} />
        </Panel>
      </div>
    </>
  );
}
