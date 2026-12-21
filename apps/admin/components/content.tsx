import type { ReactNode } from "react";
import { defaultLocale, isLocale, type Locale } from "@/i18n/config";

/**
 * The language of a piece of user content: the API's `locale` when the item has one (phase 2
 * adds it to content), else Uzbek, the language every text has today.
 */
export function contentLang(item?: object | null): Locale {
  return item && "locale" in item && isLocale(item.locale) ? item.locale : defaultLocale;
}

/**
 * User content inside the interface (course, lesson and lab texts, names): marked with its own
 * language (WCAG 3.1.2, D-19.23), because it is not translated with the page.
 */
export function Content({
  of,
  className,
  children,
}: {
  /** The API item the text belongs to; without one the text is Uzbek. */
  of?: object | null;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span lang={contentLang(of)} className={className}>
      {children}
    </span>
  );
}

/** `text` marked as content, or `null` when there is none (the caller shows its own "—"). */
export function asContent(text: string | null | undefined, of?: object | null) {
  return text ? <Content of={of}>{text}</Content> : null;
}

/**
 * The language of the texts the admin forms edit: the Uzbek source of each course, lesson, lab,
 * exam and article (phase 2 adds the other languages beside it). Set on the fields, so spelling
 * and screen readers use Uzbek there whatever the interface language is.
 */
export const SOURCE_LANG: Locale = defaultLocale;
