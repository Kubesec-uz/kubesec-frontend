import "server-only";

function realmUrl(path: string) {
  const issuer = process.env.AUTH_KEYCLOAK_ISSUER;
  return issuer ? `${issuer.replace(/\/$/, "")}${path}` : null;
}

/**
 * Password, two-factor and sessions are managed in Keycloak's account console; `null` when
 * Keycloak is not configured.
 */
export const accountConsoleUrl = (page = "") => realmUrl(`/account${page}`);

/** Keycloak's "forgot password" page, which mails a reset link. */
export const passwordResetUrl = () =>
  realmUrl(
    `/login-actions/reset-credentials?client_id=${encodeURIComponent(process.env.AUTH_KEYCLOAK_ID ?? "")}`,
  );
