"use client";

import { Button, NotificationItem } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { LearnerNotification } from "@/lib/mock/notifications";

/** The list and "Hammasini o'qilgan deb belgilash" (marks every row read on the page). */
export function NotificationList({ items }: { items: LearnerNotification[] }) {
  const t = useTranslations("notifications");
  const tc = useTranslations("common");
  const [read, setRead] = useState(false);

  return (
    <>
      <div className="flex justify-end">
        <Button
          variant="outline"
          className="px-[22px] font-normal"
          disabled={read || items.every((item) => !item.unread)}
          onClick={() => setRead(true)}
        >
          {t("markAll")}
        </Button>
      </div>
      <section
        aria-label={t("listLabel")}
        className="border-line-strong bg-surface overflow-hidden rounded-xl border"
      >
        <ul className="m-0 list-none p-0">
          {items.map((item) => (
            <NotificationItem
              key={item.id}
              title={item.title}
              description={item.description}
              date={item.date}
              dateTone={item.tone}
              unread={item.unread && !read}
              unreadLabel={tc("unread")}
            />
          ))}
        </ul>
      </section>
    </>
  );
}
