import { AdminPageHeader } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { EventForm } from "@/components/ctf/event-form";
import { Panel } from "@/components/panel";
import { routes } from "@/lib/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ctf.event");
  return { title: t("newTitle") };
}

/** /ctf/events/new — a new event starts as a draft; its challenges follow in its editor. */
export default async function NewCtfEventPage() {
  const t = await getTranslations("ctf.event");
  return (
    <>
      <AdminPageHeader
        title={t("newTitle")}
        subtitle={
          <Link href={routes.ctfEvents} className="hover:text-fg">
            {t("back")}
          </Link>
        }
      />
      <Panel id="event-settings" title={t("settings")}>
        <EventForm />
      </Panel>
    </>
  );
}
