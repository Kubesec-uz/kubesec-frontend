import "server-only";
import { auth, authConfigured } from "@/auth";

export type SessionUser = { name?: string | null; email?: string | null; initials: string };

function initialsOf(name?: string | null, email?: string | null) {
  const source = name?.trim() || email?.split("@")[0] || "";
  const parts = source.split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0]![0]! + parts[1]![0]! : source.slice(0, 2);
  return letters.toUpperCase();
}

/** The signed-in user, or null. Without Keycloak configured everyone is signed out. */
export async function getSessionUser(): Promise<SessionUser | null> {
  if (!authConfigured) return null;
  const session = await auth();
  if (!session?.user) return null;
  const { name, email } = session.user;
  return { name, email, initials: initialsOf(name, email) };
}
