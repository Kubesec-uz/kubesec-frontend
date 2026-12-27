import { AdminPageHeader, Badge, Button, DataTable, EmptyState } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { Pager } from "@/components/pager";
import { load, loadOptional } from "@/lib/api";
import { formatsFor } from "@/lib/format";
import { routes } from "@/lib/navigation";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";
import { inviteTone } from "@/lib/tones";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("invites");
  return { title: t("title") };
}

/**
 * /users/invites (step 22) — not designed: the invite codes of the closed beta, built from the
 * tables of the neighbouring pages. The codes themselves are not here: they are shown once.
 */
export default async function InvitesPage({
  searchParams,
}: {
  searchParams: Promise<{ cursor?: string }>;
}) {
  const { cursor } = await searchParams;
  const [codes, settings, t, locale] = await Promise.all([
    load((api) =>
      api.GET("/api/v1/admin/invite-codes", { params: { query: { cursor, limit: 20 } } }),
    ),
    loadOptional((api) => api.GET("/api/v1/admin/settings")),
    getTranslations("invites"),
    getLocale(),
  ]);
  const f = formatsFor(locale);
  // Not said when the settings did not come.
  const off = settings?.security.some(({ key, enabled }) => key === "inviteOnly" && !enabled);

  return (
    <>
      <AdminPageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <Button asChild>
            <Link href={routes.newInvite}>{t("add")}</Link>
          </Button>
        }
      />
      {off ? <p className="text-15 text-warning m-0">{t("betaOff")}</p> : null}
      {codes.items.length ? (
        <DataTable
          caption={t("title")}
          minWidth={760}
          rows={codes.items}
          rowKey={(row) => row.id}
          columns={[
            {
              key: "note",
              header: t("columns.note"),
              className: primaryCell,
              cell: (row) => (
                <Link
                  href={routes.invite(row.id)}
                  className="text-fg hover:text-accent-hover wrap-anywhere"
                >
                  {row.note}
                </Link>
              ),
            },
            {
              key: "status",
              header: t("columns.status"),
              cell: (row) => (
                <Badge tone={inviteTone[row.status]} className={cellBadge}>
                  {t(`status.${row.status}`)}
                </Badge>
              ),
            },
            {
              key: "used",
              header: t("columns.used"),
              className: bodyCell,
              cell: (row) => `${f.number(row.used)} / ${f.number(row.maxUses)}`,
            },
            {
              key: "expires",
              header: t("columns.expires"),
              className: bodyCell,
              cell: (row) => f.dateTime(row.expiresAt),
            },
            {
              key: "createdBy",
              header: t("columns.createdBy"),
              className: bodyCell,
              cell: (row) => row.createdBy ?? "—",
            },
          ]}
        />
      ) : (
        <EmptyState title={t("empty")} description={t("emptyText")} />
      )}
      <Pager path={routes.invites} cursor={cursor} next={codes.nextCursor} />
    </>
  );
}
