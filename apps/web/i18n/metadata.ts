import "server-only";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { localizedHref } from "../lib/routes";
import { defaultLocale, type Locale } from "./config";
import { PATHNAME_HEADER } from "./routing";

/** The site's public address for absolute links in metadata and the sitemap (AUTH_URL). */
export function siteUrl(): URL {
  return new URL(process.env.AUTH_URL || "http://localhost:3000");
}

/** A page's path in every language: uz, ru, en, and x-default (Uzbek, the default). */
export function languageAlternates(path: string): Record<Locale | "x-default", string> {
  return {
    uz: localizedHref("uz", path),
    ru: localizedHref("ru", path),
    en: localizedHref("en", path),
    "x-default": localizedHref(defaultLocale, path),
  };
}

/**
 * canonical and hreflang for the page being rendered (D-19.13). The path without the language
 * comes from proxy.ts, so every page gets them without repeating its own address.
 */
export async function pageAlternates(locale: Locale): Promise<Metadata["alternates"]> {
  const path = (await headers()).get(PATHNAME_HEADER) ?? "/";
  return { canonical: localizedHref(locale, path), languages: languageAlternates(path) };
}
