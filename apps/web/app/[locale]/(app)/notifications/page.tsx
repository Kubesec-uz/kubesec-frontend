import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LearnerHeader } from "@/components/app/learner-header";
import { NotificationList } from "@/components/notifications/notification-list";
import { EmptyResults } from "@/components/empty-results";
import { load } from "@/lib/api";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("notifications");
  return { title: t("title") };
}

/** Notifications.dc.html — /notifications */
export default async function NotificationsPage() {
  const t = await getTranslations("notifications");
  // The latest hundred; older ones have no screen in the design.
  const { items, unreadCount } = await load((api) =>
    api.GET("/api/v1/me/notifications", { params: { query: { limit: 100 } } }),
  );

  return (
    <>
      <div className="bg-app-hero">
        <LearnerHeader />
        <section
          aria-labelledby="notifications-title"
          className="max-w-page mx-auto box-content flex flex-col gap-1.5 px-6 pt-6 pb-8"
        >
          <h1 id="notifications-title" className="font-heading text-32 text-fg m-0 font-bold">
            {t("title")}
          </h1>
          <p className="text-16 text-muted m-0">
            {unreadCount > 0 ? t("unread", { n: unreadCount }) : t("allRead")}
          </p>
        </section>
      </div>
      <main className="max-w-page mx-auto box-content flex flex-col gap-5 px-6 pt-2 pb-16">
        {items.length > 0 ? (
          <NotificationList items={items} unreadCount={unreadCount} />
        ) : (
          <EmptyResults title={t("empty")} />
        )}
      </main>
    </>
  );
}
