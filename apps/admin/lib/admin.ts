import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth, authConfigured } from "@/auth";
import { mockAdmin } from "@/lib/mock/admin";

export type Admin = { name: string; initials: string; role: string };

function initialsOf(name?: string | null, email?: string | null) {
  const source = name?.trim() || email?.split("@")[0] || "";
  const parts = source.split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0]![0]! + parts[1]![0]! : source.slice(0, 2);
  return letters.toUpperCase();
}

/**
 * The admin for every page. Without Keycloak (local stub) the design's placeholder admin is shown.
 * With Keycloak a session is required (signed-out visitors go to /signin), and when
 * AUTH_ADMIN_ROLE is set the user must have that realm role; otherwise `null` (no access).
 */
export const getAdmin = cache(async (): Promise<Admin | null> => {
  if (!authConfigured) return mockAdmin;
  const session = await auth();
  if (!session?.user) redirect("/signin");
  const role = process.env.AUTH_ADMIN_ROLE;
  if (role && !session.roles.includes(role)) return null;
  const { name, email } = session.user;
  return {
    name: name?.trim() || email || mockAdmin.name,
    initials: initialsOf(name, email),
    // The design's role label until admin roles come from the API.
    role: mockAdmin.role,
  };
});
