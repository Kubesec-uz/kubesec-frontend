"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { Button, cn, NotificationItem, toast } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  useActionState,
  useOptimistic,
  useRef,
  type ComponentProps,
  type CSSProperties,
} from "react";
import { useProblemText } from "@/components/form-error";
import { markNotificationsRead } from "@/lib/actions/account";
import { ownLang } from "@/lib/content-lang";
import { useFormat } from "@/lib/format";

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

/** A notification's `link` when it is a path of this app (never another site's address). */
const pathOf = (link?: string | null) =>
  link?.startsWith("/") && !link.startsWith("//") ? link : null;

/**
 * The list and "Hammasini o'qilgan deb belgilash". A notification with a `link` (a class, a live
 * lesson, the forum thread of a reply) opens it: its title's link covers the row. The unread ones (new since the last visit)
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
  const problemText = useProblemText();
  const f = useFormat();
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
        description: problemText(result),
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
          {items.map((item) => {
            const href = pathOf(item.link);
            return (
              <NotificationItem
                key={item.id}
                title={
                  href ? (
                    <Link
                      href={href}
                      lang={ownLang(item)}
                      className="text-fg hover:text-accent-hover focus-visible:outline-accent rounded-sm after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-2"
                    >
                      {item.title}
                    </Link>
                  ) : (
                    <span lang={ownLang(item)}>{item.title}</span>
                  )
                }
                description={<span lang={ownLang(item)}>{item.body}</span>}
                date={f.date(item.createdAt)}
                dateTone={TONE[item.kind]}
                unread={!item.read && !allRead}
                unreadLabel={tc("unread")}
                className={cn(href && "relative", order.has(item.id) && "motion-shift-enter")}
                style={
                  order.has(item.id)
                    ? ({
                        "--ks-delay": `calc(${Math.min(order.get(item.id)!, 11)} * var(--stagger))`,
                      } as CSSProperties)
                    : undefined
                }
              />
            );
          })}
        </ul>
      </section>
    </>
  );
}
