/** Realm roles from a Keycloak access token (`realm_access.roles`). Empty when absent. */
export function realmRoles(accessToken: string): string[] {
  try {
    const payload = JSON.parse(
      Buffer.from(accessToken.split(".")[1] ?? "", "base64url").toString(),
    );
    const roles = payload?.realm_access?.roles;
    return Array.isArray(roles) ? roles.filter((r): r is string => typeof r === "string") : [];
  } catch {
    return [];
  }
}

/** A same-app path to return to after sign-in; anything else (another origin) becomes "/". */
export function safeRedirect(callbackUrl: string | null | undefined): string {
  return callbackUrl?.startsWith("/") &&
    !callbackUrl.startsWith("//") &&
    !callbackUrl.startsWith("/\\")
    ? callbackUrl
    : "/";
}
