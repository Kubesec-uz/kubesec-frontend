/**
 * A page on the public site, or `null` when KUBESEC_WEB_URL is not set. Read on the server for each
 * request, not built into the bundle, so one image serves every address (D-18.1).
 */
export function webUrl(path: string): string | null {
  const base = process.env.KUBESEC_WEB_URL?.replace(/\/$/, "");
  return base ? `${base}${path}` : null;
}
