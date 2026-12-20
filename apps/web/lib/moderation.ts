import "server-only";
import type { SessionUser } from "@kubesec/auth";
import { loadOptional } from "@/lib/api";

/** The realm role that hides any thread, reply or comment (backend D-117). */
const MODERATOR_ROLE = "moderator";
/** The realm role of teachers: they hide comments on their classes' lessons only (D-117). */
const TEACHER_ROLE = "teacher";

/**
 * Whether the signed-in user sees "Yashirish" on forum threads and replies and on article and
 * docs comments: moderators and administrators (`AUTH_ADMIN_ROLE`, as in the admin app; default
 * `kubesec-admin`). This only decides what is shown: core-api checks every hide.
 */
export function canModerate(user: Pick<SessionUser, "roles"> | null): boolean {
  if (!user) return false;
  const admin = process.env.AUTH_ADMIN_ROLE || "kubesec-admin";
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
