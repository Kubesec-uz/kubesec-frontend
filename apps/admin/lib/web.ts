import { missingTarget } from "@/lib/mock/targets";

/** A page on the public site (NEXT_PUBLIC_WEB_URL), or "#" when the site URL is not set. */
export function webUrl(path: string): string {
  const base = process.env.NEXT_PUBLIC_WEB_URL?.replace(/\/$/, "");
  return base ? `${base}${path}` : missingTarget;
}
