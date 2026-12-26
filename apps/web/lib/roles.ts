import type { SessionUser } from "@kubesec/auth";

/** Realm roles the web app looks at. Only what is shown depends on them: core-api checks again. */
export const TEACHER_ROLE = "teacher";
/** Hides any thread, reply or comment (backend D-117). */
export const MODERATOR_ROLE = "moderator";
/** The administrators' role, as in the admin app (`AUTH_ADMIN_ROLE`, default `kubesec-admin`). */
export const adminRole = () => process.env.AUTH_ADMIN_ROLE || "kubesec-admin";

type WithRoles = Pick<SessionUser, "roles"> | null | undefined;

export const hasRole = (user: WithRoles, role: string) => Boolean(user?.roles.includes(role));

/** Teachers host live lessons; administrators may open every studio (core-api's studio rule). */
export const canHostLive = (user: WithRoles) =>
  hasRole(user, TEACHER_ROLE) || hasRole(user, adminRole());

/** The teacher's area (`/teach`): the `teacher` role only, as core-api's `/teach` routes (D-255). */
export const isTeacher = (user: WithRoles) => hasRole(user, TEACHER_ROLE);
