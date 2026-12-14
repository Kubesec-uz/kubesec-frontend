import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LearnerHeader } from "@/components/app/learner-header";
import { NotificationList } from "@/components/notifications/notification-list";
import { notifications, unreadCount } from "@/lib/mock/notifications";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("notifications");
  return { title: t("title") };
}

/** Notifications.dc.html — /notifications */
export default async function NotificationsPage() {
  const t = await getTranslations("notifications");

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
          <p className="text-16 text-muted m-0">{t("unread", { n: unreadCount })}</p>
        </section>
      </div>
      <main className="max-w-page mx-auto box-content flex flex-col gap-5 px-6 pt-2 pb-16">
        <NotificationList items={notifications} />
      </main>
    </>
  );
}
