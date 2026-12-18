import "server-only";

/** The themed "forgot password" page, which mails a reset link; `null` when sign-in is not set up. */
export function passwordResetUrl() {
  const { AUTH_KEYCLOAK_ISSUER: issuer, AUTH_KEYCLOAK_ID: client } = process.env;
  if (!issuer || !client) return null;
  const query = new URLSearchParams({ client_id: client });
  return `${issuer.replace(/\/$/, "")}/login-actions/reset-credentials?${query}`;
}
