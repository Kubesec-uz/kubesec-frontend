"use client";

import type { Schemas } from "@kubesec/api-client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ReasonDialog } from "@/components/forms/ask-dialog";
import { blockUser, unblockUser } from "@/lib/actions/users";
import { routes } from "@/lib/navigation";

/** The "•••" menu of a row (AdminUsers.dc.html). */
export function UserMenu({ user }: { user: Schemas["AdminUserItem"] }) {
  const t = useTranslations("users");
  const router = useRouter();
  const [blocking, setBlocking] = useState(false);
  const [, startTransition] = useTransition();
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          look="bare"
          indicator={false}
          aria-label={t("actionsFor", { name: user.displayName })}
        >
          •••
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => router.push(routes.user(user.id))}>
            {t("open")}
          </DropdownMenuItem>
          {user.status === "blocked" ? (
            <DropdownMenuItem
              onSelect={() =>
                startTransition(async () => {
                  const result = await unblockUser(user.id);
                  // The account's page has the button too, and can show why it failed.
                  if (!result.ok) router.push(routes.user(user.id));
                })
              }
            >
              {t("unblock")}
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onSelect={() => setBlocking(true)}>{t("block")}</DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <ReasonDialog
        open={blocking}
        onOpenChange={setBlocking}
        title={t("blockTitle", { name: user.displayName })}
        text={t("blockText")}
        action={t("block")}
        run={(reason) => blockUser(user.id, reason)}
      />
    </>
  );
}
