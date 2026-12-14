import { existsSync } from "node:fs";

/** Servers under test. Default ports keep clear of `next dev` (3000/3001). */
export const WEB_URL = process.env.WEB_URL ?? "http://127.0.0.1:3100";
export const ADMIN_URL = process.env.ADMIN_URL ?? "http://127.0.0.1:3101";

/** The lesson HLS test only runs when the dev stream exists (`pnpm --filter @kubesec/web dev:hls`). */
export const HAS_HLS = existsSync(
  new URL("../../apps/web/public/dev-hls/lesson.m3u8", import.meta.url),
);
