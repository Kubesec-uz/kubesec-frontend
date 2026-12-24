"use client";

import { useEffect } from "react";
import type { Locale } from "./config";

/**
 * A page whose address differs per language (a docs page: its slugs are translated) says so
 * here, and the language switcher goes to the address of the chosen language instead of the
 * same path. Kept outside React state: it is read only at the moment of a click.
 */
let current: Partial<Record<Locale, string>> | null = null;

/** The path (without the language) of the open page in `locale`, when it has one of its own. */
export const alternatePath = (locale: Locale): string | undefined => current?.[locale];

/** Rendered by the page; holds its paths while it is open. */
export function PageAlternates({ paths }: { paths: Partial<Record<Locale, string>> }) {
  const key = JSON.stringify(paths);
  useEffect(() => {
    const mine = JSON.parse(key) as Partial<Record<Locale, string>>;
    current = mine;
    return () => {
      if (current === mine) current = null;
    };
  }, [key]);
  return null;
}
