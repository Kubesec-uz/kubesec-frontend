"use client";

import type { Schemas } from "@kubesec/api-client";
import { formatDate } from "@kubesec/api-client/format";
import type { ActionResult } from "@kubesec/api-client/result";
import { Button, NotificationItem, toast } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import {
  useActionState,
  useOptimistic,
  useRef,
  type ComponentProps,
  type CSSProperties,
} from "react";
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
  class_assignment: "blue",
  class_deadline: "warning",
  class_announcement: "blue",
  live_starting: "green",
};

/**
 * The list and "Hammasini o'qilgan deb belgilash". The unread ones (new since the last visit)
 * slide in one after another with the page. Marking is optimistic: the rows turn read at once
 * (the dots fade); if the API says no, they turn back and an error toast offers a retry.
 */
export function NotificationList({
  items,
  unreadCount,
}: {
  items: Schemas["NotificationItem"][];
  unreadCount: number;
}) {
  const t = useTranslations("notifications");
  const tc = useTranslations("common");
  const te = useTranslations("errors");
  const form = useRef<HTMLFormElement>(null);
  // Each unread one's place among the unread, for its turn to slide in.
  const order = new Map(items.filter((item) => !item.read).map((item, i) => [item.id, i]));
  const [allRead, setAllRead] = useOptimistic(false);
  const [, markAll, pending] = useActionState(async (): Promise<ActionResult> => {
    setAllRead(true);
    const result = await markNotificationsRead();
    if (!result.ok) {
      toast({
        tone: "error",
        title: t("markFailed"),
        description: te(result.error),
        action: { label: t("retry"), onClick: () => form.current?.requestSubmit() },
      });
    }
    return result;
  }, null);

  return (
    <>
      <form ref={form} action={markAll} className="flex flex-wrap items-center justify-end gap-3">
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
              unread={!item.read && !allRead}
              unreadLabel={tc("unread")}
              className={order.has(item.id) ? "motion-shift-enter" : undefined}
              style={
                order.has(item.id)
                  ? ({
                      "--ks-delay": `calc(${Math.min(order.get(item.id)!, 11)} * var(--stagger))`,
                    } as CSSProperties)
                  : undefined
              }
            />
          ))}
        </ul>
      </section>
    </>
  );
}
