import type { Schemas } from "@kubesec/api-client";
import { AdminPageHeader, Badge, DataTable, EmptyState, SearchInput } from "@kubesec/ui";
import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { EmptyAction } from "@/components/empty-action";
import { FilterLinks } from "@/components/filter-links";
import { Pager } from "@/components/pager";
import { ListSkeleton, Loading } from "@/components/skeletons";
import { load } from "@/lib/api";
import { formatsFor } from "@/lib/format";
import { routes, withQuery } from "@/lib/navigation";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";
import { feedbackTone } from "@/lib/tones";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("feedback");
  return { title: t("title") };
}

const STATUSES: Schemas["FeedbackStatus"][] = ["open", "done"];
const SENDERS = ["account", "visitor"] as const;
/** core-api refuses a longer search. */
const SEARCH_MAX = 100;

type Search = Promise<{ status?: string; sender?: string; q?: string; cursor?: string }>;

/** /feedback — not designed: the messages of the feedback button, in the look of /users. */
export default function FeedbackPage(props: Parameters<typeof Feedback>[0]) {
  const t = useTranslations("feedback");
  return (
    <Loading fallback={<ListSkeleton title={t("title")} filters={STATUSES.length + 1} />}>
      <Feedback {...props} />
    </Loading>
  );
}

async function Feedback({ searchParams }: { searchParams: Search }) {
  const wanted = await searchParams;
  const q = wanted.q?.trim().slice(0, SEARCH_MAX) || undefined;
  const status = STATUSES.find((key) => key === wanted.status);
  const sender = SENDERS.find((key) => key === wanted.sender);
  const query = { q, status, sender };
  const [messages, t, locale] = await Promise.all([
    load((api) =>
      api.GET("/api/v1/admin/feedback", {
        params: { query: { ...query, cursor: wanted.cursor, limit: 20 } },
      }),
    ),
    getTranslations("feedback"),
    getLocale(),
  ]);
  const f = formatsFor(locale);

  return (
    <>
      <AdminPageHeader title={t("title")} subtitle={t("subtitle")} />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3.5">
        <form action={routes.feedback} role="search" className="contents">
          {status ? <input type="hidden" name="status" value={status} /> : null}
          {sender ? <input type="hidden" name="sender" value={sender} /> : null}
          <SearchInput
            key={q}
            name="q"
            maxLength={SEARCH_MAX}
            label={t("search")}
            placeholder={t("search")}
            defaultValue={q}
            wrapperClassName="min-w-[min(330px,100%)]"
          />
        </form>
        <FilterLinks
          label={t("filters")}
          items={[undefined, ...STATUSES].map((key) => ({
            key: key ?? "all",
            label: key ? t(`status.${key}`) : t("all"),
            href: withQuery(routes.feedback, { ...query, status: key }),
            active: key === status,
          }))}
        />
        <FilterLinks
          label={t("senders")}
          items={[undefined, ...SENDERS].map((key) => ({
            key: key ?? "all",
            label: key ? t(`sender.${key}`) : t("all"),
            href: withQuery(routes.feedback, { ...query, sender: key }),
            active: key === sender,
          }))}
        />
      </div>
      {messages.items.length ? (
        <DataTable
          caption={t("title")}
          minWidth={760}
          rows={messages.items}
          rowKey={(row) => row.id}
          columns={[
            {
              key: "text",
              header: t("columns.text"),
              className: primaryCell,
              cell: (row) => (
                <span className="flex max-w-[420px] min-w-[200px] flex-col gap-1">
                  <Link
                    href={routes.feedbackMessage(row.id)}
                    className="text-fg hover:text-accent-hover line-clamp-2 [overflow-wrap:anywhere]"
                  >
                    {row.text}
                  </Link>
                  {row.screenshot ? (
                    <span className="text-13 text-subtle">{t("withScreenshot")}</span>
                  ) : null}
                </span>
              ),
            },
            {
              key: "page",
              header: t("columns.page"),
              className: `${bodyCell} font-mono [overflow-wrap:anywhere]`,
              cell: (row) => row.page,
            },
            {
              key: "sender",
              header: t("columns.sender"),
              className: bodyCell,
              cell: (row) => row.user?.displayName ?? t("sender.visitor"),
            },
            {
              key: "sent",
              header: t("columns.sent"),
              className: bodyCell,
              cell: (row) => f.dateTime(row.createdAt),
            },
            {
              key: "status",
              header: t("columns.status"),
              cell: (row) => (
                <Badge tone={feedbackTone[row.status]} className={cellBadge}>
                  {t(`status.${row.status}`)}
                </Badge>
              ),
            },
          ]}
        />
      ) : (
        <EmptyState
          title={t("empty")}
          action={<EmptyAction filtered={!!(q || status || sender)} listHref={routes.feedback} />}
        />
      )}
      <Pager
        path={routes.feedback}
        query={query}
        cursor={wanted.cursor}
        next={messages.nextCursor}
      />
    </>
  );
}
