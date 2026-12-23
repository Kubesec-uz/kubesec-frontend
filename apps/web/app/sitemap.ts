import type { MetadataRoute } from "next";
import { locales } from "@/i18n/config";
import { languageAlternates, siteUrl } from "@/i18n/metadata";
import { loadOptional } from "@/lib/api";
import { billingEnabled } from "@/lib/billing";
import { localizedHref, routes } from "@/lib/routes";

/** Built per request: the courses and articles come from the API. */
export const dynamic = "force-dynamic";

/** The pricing page is listed only while plans are sold: without billing it is noindex (D-19.54). */
const publicPages = () => [
  routes.home,
  routes.courses,
  routes.articles,
  ...(billingEnabled() ? [routes.pricing] : []),
  routes.about,
  routes.community,
];

/**
 * The public pages in every language, each with its hreflang alternates (D-19.13; Next.js
 * sitemap `alternates.languages`). Without the API, only the fixed pages.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [courses, articles] = await Promise.all([
    loadOptional((api) => api.GET("/api/v1/courses", { params: { query: { limit: 100 } } })),
    loadOptional((api) => api.GET("/api/v1/articles", { params: { query: { limit: 100 } } })),
  ]);
  const paths = [
    ...publicPages(),
    ...(courses?.items ?? []).map(({ slug }) => `${routes.courses}/${slug}`),
    ...(articles?.items ?? []).map(({ slug }) => `${routes.articles}/${slug}`),
  ];
  const base = siteUrl();
  const absolute = (href: string) => new URL(href, base).href;
  return paths.flatMap((path) => {
    const languages = Object.fromEntries(
      Object.entries(languageAlternates(path)).map(([lang, href]) => [lang, absolute(href)]),
    );
    return locales.map((locale) => ({
      url: absolute(localizedHref(locale, path)),
      alternates: { languages },
    }));
  });
}
