"use client";

import {
  Badge,
  badgeVariants,
  Button,
  cn,
  DataTable,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  EmptyState,
  PagerSimple,
  SearchInput,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { type AdminUser, planTone, userStatusTone } from "@/lib/mock/users";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";
import { outlineButton } from "@/lib/buttons";

const filters = ["all", "pro", "free", "blocked"] as const;
type Filter = (typeof filters)[number];

function matches(user: AdminUser, filter: Filter, query: string) {
  const q = query.trim().toLowerCase();
  if (q && !`${user.name} ${user.email}`.toLowerCase().includes(q)) return false;
  if (filter === "pro" || filter === "free") return user.plan === filter;
  if (filter === "blocked") return user.status === "blocked";
  return true;
}

/**
 * Search, plan/status filters, the table and the pager (AdminUsers.dc.html). The filters and
 * "Bloklash" work on the page only; the pager is inactive until users come from the API.
 */
export function UsersTable({ users }: { users: AdminUser[] }) {
  const t = useTranslations("users");
  const [rows, setRows] = useState(users);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const visible = rows.filter((user) => matches(user, filter, query));

  const toggleBlock = (id: string) =>
    setRows((current) =>
      current.map((user) =>
        user.id === id
          ? { ...user, status: user.status === "blocked" ? "active" : "blocked" }
          : user,
      ),
    );

  return (
    <>
      <div className="flex flex-wrap items-center gap-2.5">
        <SearchInput
          label={t("search")}
          placeholder={t("search")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          wrapperClassName="min-w-[min(330px,100%)]"
        />
        <div role="group" aria-label={t("filters")} className="flex flex-wrap gap-2.5">
          {filters.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
              className={cn(
                badgeVariants({ tone: filter === key ? "blue" : "muted" }),
                "touch-target",
              )}
            >
              {t(`filter.${key}`)}
            </button>
          ))}
        </div>
      </div>
      {visible.length ? (
        <DataTable
          caption={t("table")}
          minWidth={760}
          rows={visible}
          rowKey={(row) => row.id}
          columns={[
            { key: "name", header: t("columns.user"), className: primaryCell },
            { key: "email", header: t("columns.email"), className: bodyCell },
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
            { key: "registered", header: t("columns.registered"), className: bodyCell },
            {
              key: "actions",
              header: t("columns.actions"),
              hideHeader: true,
              cell: (row) => (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    look="bare"
                    indicator={false}
                    aria-label={t("actionsFor", { name: row.name })}
                  >
                    •••
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => toggleBlock(row.id)}>
                      {row.status === "blocked" ? t("unblock") : t("block")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ),
            },
          ]}
        />
      ) : (
        <EmptyState
          title={t("empty")}
          action={
            <Button
              {...outlineButton}
              onClick={() => {
                setFilter("all");
                setQuery("");
              }}
            >
              {t("reset")}
            </Button>
          }
        />
      )}
      <PagerSimple
        summary={t("range")}
        previous={(className) => (
          <span role="link" aria-disabled="true" className={className}>
            ← {t("previous")}
          </span>
        )}
        next={(className) => (
          <span role="link" aria-disabled="true" className={className}>
            {t("next")} →
          </span>
        )}
      />
    </>
  );
}
