import { AdminPageHeader, Badge, DataTable } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { cache } from "react";
import { Facts } from "@/components/facts";
import { Panel } from "@/components/panel";
import { RevokeInvite } from "@/components/users/invite-code";
import { load } from "@/lib/api";
import { formatsFor } from "@/lib/format";
import { routes } from "@/lib/navigation";
import { uuidParam } from "@/lib/params";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";
import { inviteTone, userStatusTone } from "@/lib/tones";

type Props = { params: Promise<{ id: string }> };

const getInvite = cache((raw: string) => {
  const id = uuidParam(raw);
  return load((api) => api.GET("/api/v1/admin/invite-codes/{id}", { params: { path: { id } } }));
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await getInvite((await params).id)).invite.note };
}

/** /users/invites/[id] (step 22) — not designed: one invite code and who came in with it. */
export default async function InvitePage({ params }: Props) {
  const { invite, accounts } = await getInvite((await params).id);
  const [t, tu, locale] = await Promise.all([
    getTranslations("invites"),
    getTranslations("users"),
    getLocale(),
  ]);
  const f = formatsFor(locale);
  return (
    <>
      <AdminPageHeader
        title={invite.note}
        subtitle={t("one")}
        actions={<Badge tone={inviteTone[invite.status]}>{t(`status.${invite.status}`)}</Badge>}
      />
      <Panel id="invite" title={t("facts")}>
        <Facts
          rows={[
            {
              label: t("used"),
              value: `${f.number(invite.used)} / ${f.number(invite.maxUses)}`,
            },
            { label: t("expiresAt"), value: f.dateTime(invite.expiresAt) },
            { label: t("createdAt"), value: f.dateTime(invite.createdAt) },
            { label: t("createdBy"), value: invite.createdBy },
            ...(invite.revokedAt
              ? [{ label: t("revokedAt"), value: f.dateTime(invite.revokedAt) }]
              : []),
          ]}
        />
        {invite.status === "active" ? <RevokeInvite id={invite.id} /> : null}
      </Panel>
      <Panel id="invite-accounts" title={t("accounts")}>
        {accounts.length ? (
          <DataTable
            caption={t("accounts")}
            minWidth={620}
            rows={accounts}
            rowKey={(row) => row.userId}
            columns={[
              {
                key: "name",
                header: tu("columns.user"),
                className: primaryCell,
                cell: (row) => (
                  <Link href={routes.user(row.userId)} className="text-fg hover:text-accent-hover">
                    {row.displayName}
                  </Link>
                ),
              },
              {
                key: "email",
                header: tu("columns.email"),
                className: bodyCell,
                cell: (row) => row.email ?? "—",
              },
              {
                key: "status",
                header: tu("columns.status"),
                cell: (row) => (
                  <Badge tone={userStatusTone[row.status]} className={cellBadge}>
                    {tu(`status.${row.status}`)}
                  </Badge>
                ),
              },
              {
                key: "at",
                header: t("columns.at"),
                className: bodyCell,
                cell: (row) => f.dateTime(row.at),
              },
            ]}
          />
        ) : (
          <p className="text-15 text-subtle m-0">{t("noAccounts")}</p>
        )}
      </Panel>
    </>
  );
}
