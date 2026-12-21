import type { MetadataRoute } from "next";
import { siteUrl } from "@/i18n/metadata";

/** AUTH_URL is read at run time, not at build time. */
export const dynamic = "force-dynamic";

/** Everything public may be crawled; the sitemap lists the pages in every language. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/auth/", "/labs/"] },
    sitemap: new URL("/sitemap.xml", siteUrl()).href,
  };
}
