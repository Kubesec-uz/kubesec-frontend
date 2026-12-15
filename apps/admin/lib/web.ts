/** A page on the public site, or `null` when NEXT_PUBLIC_WEB_URL is not set. */
export function webUrl(path: string): string | null {
  const base = process.env.NEXT_PUBLIC_WEB_URL?.replace(/\/$/, "");
  return base ? `${base}${path}` : null;
}
