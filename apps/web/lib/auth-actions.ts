"use server";

import { getLocale } from "next-intl/server";
import { signOut } from "@/auth";
import { localizedHref, routes } from "@/lib/routes";

/** Ends the session here and in the identity server; the home page opens in the same language. */
export async function signOutAction() {
  await signOut({ redirectTo: localizedHref(await getLocale(), routes.home) });
}
