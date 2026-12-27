import { existsSync } from "node:fs";

/** Servers under test (Next.js redirects from 127.0.0.1 to localhost). Default ports keep clear of `next dev` (3000/3001). */
export const WEB_URL = process.env.WEB_URL ?? "http://localhost:3100";
export const ADMIN_URL = process.env.ADMIN_URL ?? "http://localhost:3101";
/** The web app once more, without billing (KUBESEC_BILLING_ENABLED unset; backend D-118). */
export const WEB_NO_BILLING_URL = process.env.WEB_NO_BILLING_URL ?? "http://localhost:3102";
/** The web app once more, during the closed beta (KUBESEC_BETA_INVITE_ONLY; backend D-289). */
export const WEB_BETA_URL = process.env.WEB_BETA_URL ?? "http://localhost:3103";
/** The fixture API. The fixtures link to this address, so it cannot be changed. */
export const API_URL = "http://127.0.0.1:4010";

/** The lesson HLS test only runs when the dev stream exists (`pnpm --filter @kubesec/web dev:hls`). */
export const HAS_HLS = existsSync(
  new URL("../../apps/web/public/dev-hls/lesson.m3u8", import.meta.url),
);
