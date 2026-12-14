import "server-only";

/**
 * Password, two-factor and sessions are managed in Keycloak's account console. Without Keycloak
 * configured (local stub) the links stay "#", like the other targets that do not exist yet.
 */
export function accountConsoleUrl() {
  const issuer = process.env.AUTH_KEYCLOAK_ISSUER;
  return issuer ? `${issuer.replace(/\/$/, "")}/account` : "#";
}
