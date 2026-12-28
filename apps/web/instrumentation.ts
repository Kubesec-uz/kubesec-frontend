/** Next.js calls this once, when the server starts and before it answers. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { acceptMalformedAddresses } = await import("@kubesec/auth/malformed-address");
    const { locales } = await import("@/i18n/config");
    acceptMalformedAddresses(locales);
  }
}
