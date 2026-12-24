import { createApiClient, unwrap } from "@kubesec/api-client";
import type { MetadataRoute } from "next";
import { locales, type Locale } from "@/i18n/config";
import { languageAlternates, siteUrl } from "@/i18n/metadata";
import { loadOptional } from "@/lib/api";
import { billingEnabled } from "@/lib/billing";
import { docHref, localizedHref, routes } from "@/lib/routes";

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

type DocNode = { id: string; kind: string; path?: string | null; children: DocNode[] };

const pagesOf = (tree: DocNode[]): DocNode[] =>
  tree.flatMap((node) => (node.kind === "page" ? [node] : pagesOf(node.children)));

/**
 * The docs pages. A page's address differs per language (its slugs are translated, step 21), so
 * the tree is read once per language, without a session, and the three are joined by the page's
 * id. Without the API, or for a language it does not answer in, no docs pages.
 */
async function docsEntries(absolute: (href: string) => string): Promise<MetadataRoute.Sitemap> {
  const trees = await Promise.all(
    locales.map(async (locale) => {
      try {
        const api = createApiClient({
          baseUrl: process.env.KUBESEC_API_URL || "http://127.0.0.1:8080",
          token: null,
          locale,
        });
        return [locale, pagesOf(await unwrap(api.GET("/api/v1/docs")))] as const;
      } catch {
        return [locale, []] as const;
      }
    }),
  );
  const byId = new Map<string, Partial<Record<Locale, string>>>();
  for (const [locale, pages] of trees) {
    for (const page of pages) {
      if (!page.path) continue;
      byId.set(page.id, {
        ...byId.get(page.id),
        [locale]: localizedHref(locale, docHref(page.path)),
      });
    }
  }
  return [...byId.values()].flatMap((hrefs) => {
    const languages = Object.fromEntries(
      Object.entries({ ...hrefs, "x-default": hrefs.uz }).flatMap(([lang, href]) =>
        href ? [[lang, absolute(href)]] : [],
      ),
    );
    return Object.values(hrefs).map((href) => ({ url: absolute(href), alternates: { languages } }));
  });
}

/**
 * The public pages in every language, each with its hreflang alternates (D-19.13; Next.js
 * sitemap `alternates.languages`), then the docs pages. Without the API, only the fixed pages.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [courses, articles] = await Promise.all([
    loadOptional((api) => api.GET("/api/v1/courses", { params: { query: { limit: 100 } } })),
    loadOptional((api) => api.GET("/api/v1/articles", { params: { query: { limit: 100 } } })),
  ]);
  const paths = [
    ...publicPages(),
    routes.docs,
    ...(courses?.items ?? []).map(({ slug }) => `${routes.courses}/${slug}`),
    ...(articles?.items ?? []).map(({ slug }) => `${routes.articles}/${slug}`),
  ];
  const base = siteUrl();
  const absolute = (href: string) => new URL(href, base).href;
  const pages = paths.flatMap((path) => {
    const languages = Object.fromEntries(
      Object.entries(languageAlternates(path)).map(([lang, href]) => [lang, absolute(href)]),
    );
    return locales.map((locale) => ({
      url: absolute(localizedHref(locale, path)),
      alternates: { languages },
    }));
  });
  return [...pages, ...(await docsEntries(absolute))];
}
