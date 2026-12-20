import "server-only";
import type { SessionUser } from "@kubesec/auth";
import { loadOptional } from "@/lib/api";
import { adminRole, MODERATOR_ROLE, TEACHER_ROLE } from "@/lib/roles";

/**
 * Whether the signed-in user sees "Yashirish" on forum threads and replies and on article and
 * docs comments: moderators and administrators (`AUTH_ADMIN_ROLE`, as in the admin app; default
 * `kubesec-admin`). This only decides what is shown: core-api checks every hide.
 */
export function canModerate(user: Pick<SessionUser, "roles"> | null): boolean {
  if (!user) return false;
  const admin = adminRole();
  return user.roles.some((role) => role === MODERATOR_ROLE || role === admin);
}

/**
 * Whether the user sees "Yashirish" on the comments of `target`. Moderators and administrators
 * always do. For a teacher on a lesson, core-api answers: only when the lesson, or its course, is
 * assigned to a class they teach.
 */
export async function canHideComments(
  user: Pick<SessionUser, "roles"> | null,
  target: string,
): Promise<boolean> {
  if (canModerate(user)) return true;
  if (!user?.roles.includes(TEACHER_ROLE) || !target.startsWith("lesson:")) return false;
  const rights = await loadOptional((api) =>
    api.GET("/api/v1/admin/comments/rights", { params: { query: { target } } }),
  );
  return rights?.hide ?? false;
}
