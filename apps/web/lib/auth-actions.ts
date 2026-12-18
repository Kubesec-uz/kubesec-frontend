"use server";

import { signOut } from "@/auth";
import { routes } from "@/lib/routes";

/** Ends the session here and in the identity server. */
export async function signOutAction() {
  await signOut({ redirectTo: routes.home });
}
