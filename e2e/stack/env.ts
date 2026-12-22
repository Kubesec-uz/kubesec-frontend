import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";

/**
 * The settings of the running stack, from the `.env` of kubesec-deploy (git-ignored, development
 * values). KUBESEC_DEPLOY_ENV names another file.
 */
const file =
  process.env.KUBESEC_DEPLOY_ENV ??
  new URL("../../../kubesec-deploy/.env", import.meta.url).pathname;

const settings = new Map(
  readFileSync(file, "utf8")
    .split("\n")
    .filter((line) => line.includes("=") && !line.startsWith("#"))
    .map((line) => {
      const at = line.indexOf("=");
      return [line.slice(0, at).trim(), line.slice(at + 1).trim()] as const;
    }),
);

function setting(name: string) {
  const value = settings.get(name);
  if (!value) throw new Error(`${name} is not in ${file}`);
  return value;
}

const domain = setting("KUBESEC_DOMAIN");
const port = setting("KUBESEC_PORT");
const origin = (name?: string, at = port) => `http://${name ? `${name}.` : ""}${domain}:${at}`;

export const WEB = origin();
export const ADMIN = origin("admin");
export const AUTH = origin("auth");
export const AUTH_ADMIN = origin("auth-admin", setting("KUBESEC_ADMIN_PORT"));
/** The mail catcher's API. By address, because only browsers know names under `.localhost`. */
export const MAIL = { url: `http://127.0.0.1:${port}`, host: `mail.${domain}:${port}` };
export const DEV_PASSWORD = setting("KUBESEC_DEV_PASSWORD");
/** core-api through the proxy, by address as the mail catcher. */
export const API = { url: `http://127.0.0.1:${port}`, host: `api.${domain}:${port}` };
/** The proxy on `localhost`, which serves only Google's YouTube return (backend D-219). */
export const LOCALHOST = `http://localhost:${port}`;
/** Where Google returns after the YouTube consent; compose's default when .env leaves it empty. */
export const YOUTUBE_REDIRECT_URI =
  settings.get("KUBESEC_YOUTUBE_REDIRECT_URI") || `${LOCALHOST}/api/v1/youtube/oauth/callback`;
/** Billing is off unless the stack's .env says "true", as in its compose file (backend D-118). */
export const BILLING = settings.get("KUBESEC_BILLING_ENABLED") === "true";

/** The current one-time code of the staff development logins (RFC 6238: SHA-1, 6 digits, 30 s). */
export function staffCode(at = Date.now()) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(at / 30_000)));
  const mac = createHmac("sha1", setting("KUBESEC_DEV_TOTP_SECRET")).update(counter).digest();
  const offset = mac[mac.length - 1]! & 0x0f;
  return String((mac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

/**
 * A one-time code nobody has sent yet: waits for the next 30-second window. Keycloak takes a code
 * once, also across test runs (a run started right after another found the teacher's code used),
 * and a code typed in the last moments of its window was refused once it arrived in the next
 * (both measured on this stack). Costs up to 30 s per staff sign-in.
 */
export async function freshStaffCode() {
  await new Promise((done) => setTimeout(done, 30_000 - (Date.now() % 30_000) + 500));
  return staffCode();
}
