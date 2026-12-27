import type { Schemas } from "@kubesec/api-client";
import { AdminPageHeader, Badge, Button, DataTable, EmptyState, SearchInput } from "@kubesec/ui";
import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { contentLang } from "@/components/content";
import { ListSkeleton, Loading } from "@/components/skeletons";
import { ExportButton } from "@/components/exports/export-button";
import { FilterLinks } from "@/components/filter-links";
import { Pager } from "@/components/pager";
import { UserMenu } from "@/components/users/user-menu";
import { load, loadOptional } from "@/lib/api";
import { outlineButton } from "@/lib/buttons";
import { formatsFor } from "@/lib/format";
import { routes, withQuery } from "@/lib/navigation";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";
import { planTone, userStatusTone } from "@/lib/tones";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("users");
  return { title: t("title") };
}

/** The design's pills; "Jamoa" and "Taklif yuborilgan" are added, because users can have them. */
const FILTERS = {
  all: {},
  pro: { plan: "pro" },
  free: { plan: "free" },
  team: { plan: "team" },
  invited: { status: "invited" },
  blocked: { status: "blocked" },
} as const satisfies Record<string, { plan?: Schemas["Plan"]; status?: Schemas["AccountStatus"] }>;
type Filter = keyof typeof FILTERS;
const filters = Object.keys(FILTERS) as Filter[];

type Search = Promise<{ q?: string; filter?: string; cursor?: string }>;

/** AdminUsers.dc.html — /users. The search and the filters are part of the address. */
export default function UsersPage(props: Parameters<typeof Users>[0]) {
  const t = useTranslations("users");
  return (
    <Loading fallback={<ListSkeleton title={t("title")} filters={filters.length + 1} />}>
      <Users {...props} />
    </Loading>
  );
}

async function Users({ searchParams }: { searchParams: Search }) {
  const { q: rawQuery, filter: rawFilter, cursor } = await searchParams;
  const q = rawQuery?.trim() || undefined;
  const filter = filters.find((key) => key === rawFilter) ?? "all";
  const query = { q, filter: filter === "all" ? undefined : filter };
  const [users, overview, t, locale] = await Promise.all([
    load((api) =>
      api.GET("/api/v1/admin/users", {
        params: { query: { q, ...FILTERS[filter], cursor, limit: 20 } },
      }),
    ),
    loadOptional((api) => api.GET("/api/v1/admin/overview")),
    getTranslations("users"),
    getLocale(),
  ]);
  const f = formatsFor(locale);

  return (
    <>
      <AdminPageHeader
        title={t("title")}
        subtitle={overview ? t("count", { n: overview.users }) : undefined}
        actions={
          <>
            <ExportButton spec={{ kind: "users", q, ...FILTERS[filter] }}>
              {t("export")}
            </ExportButton>
            <Button asChild {...outlineButton}>
              <Link href={routes.invites}>{t("invites")}</Link>
            </Button>
            <Button asChild>
              <Link href={routes.newUser}>{t("add")}</Link>
            </Button>
          </>
        }
      />
      <div className="flex flex-wrap items-center gap-2.5">
        <form action={routes.users} role="search" className="contents">
          {filter === "all" ? null : <input type="hidden" name="filter" value={filter} />}
          <SearchInput
            key={q}
            name="q"
            label={t("search")}
            placeholder={t("search")}
            defaultValue={q}
            wrapperClassName="min-w-[min(330px,100%)]"
          />
        </form>
        <FilterLinks
          label={t("filters")}
          items={filters.map((key) => ({
            key,
            label: t(`filter.${key}`),
            href: withQuery(routes.users, { q, filter: key === "all" ? undefined : key }),
            active: key === filter,
          }))}
        />
      </div>
      {users.items.length ? (
        <DataTable
          caption={t("table")}
          minWidth={760}
          rows={users.items}
          rowKey={(row) => row.id}
          columns={[
            {
              key: "name",
              header: t("columns.user"),
              className: primaryCell,
              cell: (row) => (
                <Link
                  href={routes.user(row.id)}
                  lang={contentLang(row)}
                  className="text-fg hover:text-accent-hover"
                >
                  {row.displayName}
                </Link>
              ),
            },
            {
              key: "email",
              header: t("columns.email"),
              className: bodyCell,
              cell: (row) => row.email ?? "—",
            },
            {
              key: "plan",
              header: t("columns.plan"),
              cell: (row) => (
                <Badge tone={planTone[row.plan]} className={cellBadge}>
                  {t(`plan.${row.plan}`)}
                </Badge>
              ),
            },
            {
              key: "status",
              header: t("columns.status"),
              cell: (row) => (
                <Badge tone={userStatusTone[row.status]} className={cellBadge}>
                  {t(`status.${row.status}`)}
                </Badge>
              ),
            },
            {
              key: "registered",
              header: t("columns.registered"),
              className: bodyCell,
              cell: (row) => f.date(row.registeredAt),
            },
            {
              key: "actions",
              header: t("columns.actions"),
              hideHeader: true,
              cell: (row) => <UserMenu user={row} />,
            },
          ]}
        />
      ) : (
        <EmptyState
          title={t("empty")}
          action={
            <Button asChild {...outlineButton}>
              <Link href={routes.users}>{t("reset")}</Link>
            </Button>
          }
        />
      )}
      <Pager path={routes.users} query={query} cursor={cursor} next={users.nextCursor} />
    </>
  );
}
