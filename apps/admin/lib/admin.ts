import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getSessionUser } from "@/auth";
import { routes } from "@/lib/navigation";

export type Admin = { name: string; initials: string };

/** Where signed-in users without the admin role end up. */
export const FORBIDDEN = `${routes.signIn}?error=forbidden`;

/**
 * The admin for every page. A session is required, and when AUTH_ADMIN_ROLE is set the user must
 * have that realm role. This only decides what is shown: core-api checks the rights on every call.
 */
export const getAdmin = cache(async (): Promise<Admin> => {
  const user = await getSessionUser();
  if (!user) redirect(routes.signIn);
  const role = process.env.AUTH_ADMIN_ROLE;
  if (role && !user.roles.includes(role)) redirect(FORBIDDEN);
  return { name: user.name?.trim() || user.email || "", initials: user.initials };
});
