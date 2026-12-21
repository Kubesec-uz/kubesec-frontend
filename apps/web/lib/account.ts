import "server-only";

/**
 * The themed "forgot password" page, which mails a reset link; `null` when sign-in is not set up.
 * `kc_locale` opens it in the site's language (the identity server's `KC_LOCALE_PARAM`): this
 * page is reached without an authorization request, so there is no `ui_locales`.
 */
export function passwordResetUrl(locale: string) {
  const { AUTH_KEYCLOAK_ISSUER: issuer, AUTH_KEYCLOAK_ID: client } = process.env;
  if (!issuer || !client) return null;
  const query = new URLSearchParams({ client_id: client, kc_locale: locale });
  return `${issuer.replace(/\/$/, "")}/login-actions/reset-credentials?${query}`;
}
