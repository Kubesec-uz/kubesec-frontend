import "server-only";

/**
 * Whether the closed beta is on: `KUBESEC_BETA_INVITE_ONLY=true`, off otherwise, as in core-api
 * (backend D-289). `/register` is then this app's own form with an invite code; the identity
 * server's registration is closed. Read per request, so a restart with another value is enough.
 */
export const inviteOnly = () => process.env.KUBESEC_BETA_INVITE_ONLY === "true";
