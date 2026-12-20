import type { SessionUser } from "@kubesec/auth";

/** The realm role of teachers; with the administrators they moderate the forum (backend D-115). */
const TEACHER_ROLE = "teacher";

/**
 * Whether the signed-in user sees "Yashirish" on forum threads and on comments: teachers and
 * administrators (`AUTH_ADMIN_ROLE`, as in the admin app; default `kubesec-admin`). This only
 * decides what is shown: core-api checks the role on every hide.
 */
export function canModerate(user: Pick<SessionUser, "roles"> | null): boolean {
  if (!user) return false;
  const admin = process.env.AUTH_ADMIN_ROLE || "kubesec-admin";
  return user.roles.some((role) => role === TEACHER_ROLE || role === admin);
}
