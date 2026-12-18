"use client";

import type { Schemas } from "@kubesec/api-client";
import { formatDate } from "@kubesec/api-client/format";
import type { ActionResult } from "@kubesec/api-client/result";
import { Button, NotificationItem } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useActionState, type ComponentProps } from "react";
import { FormError } from "@/components/form-error";
import { markNotificationsRead } from "@/lib/actions/account";

const TONE: Record<
  Schemas["NotificationKind"],
  ComponentProps<typeof NotificationItem>["dateTone"]
> = {
  welcome: "blue",
  certificate_issued: "green",
  exam_passed: "green",
  payment_succeeded: "green",
  payment_refunded: "warning",
  forum_reply: "muted",
};

/** The list and "Hammasini o'qilgan deb belgilash". */
export function NotificationList({
  items,
  unreadCount,
}: {
  items: Schemas["NotificationItem"][];
  unreadCount: number;
}) {
  const t = useTranslations("notifications");
  const tc = useTranslations("common");
  const [result, markAll, pending] = useActionState(
    markNotificationsRead,
    null as ActionResult | null,
  );

  return (
    <>
      <form action={markAll} className="flex flex-wrap items-center justify-end gap-3">
        <FormError result={result} />
        <Button
          type="submit"
          variant="outline"
          className="px-[22px] font-normal"
          disabled={unreadCount === 0}
          loading={pending}
        >
          {t("markAll")}
        </Button>
      </form>
      <section
        aria-label={t("listLabel")}
        className="border-line-strong bg-surface overflow-hidden rounded-xl border"
      >
        <ul className="m-0 list-none p-0">
          {items.map((item) => (
            <NotificationItem
              key={item.id}
              title={item.title}
              description={item.body}
              date={formatDate(item.createdAt)}
              dateTone={TONE[item.kind]}
              unread={!item.read}
              unreadLabel={tc("unread")}
            />
          ))}
        </ul>
      </section>
    </>
  );
}
