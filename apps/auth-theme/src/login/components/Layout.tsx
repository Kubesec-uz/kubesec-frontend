import { cn, Logo, Prompt, TerminalOutput } from "@kubesec/ui/core";
import { useEffect, type CSSProperties, type ReactNode } from "react";
import type { KcContext } from "../KcContext";
import type { I18n } from "../i18n";
import { TAB_SWITCH_KEY } from "./parts";

/** The tab a tab switch on the previous page opened (AuthTabs leaves it); read once per page. */
const switchedTo = (() => {
  try {
    const to = sessionStorage.getItem(TAB_SWITCH_KEY);
    sessionStorage.removeItem(TAB_SWITCH_KEY);
    return to;
  } catch {
    return null;
  }
})();

/** How the form column comes in: see Layout. */
export type Entrance = "rise" | "from-left" | "from-right" | "still";

export function entrance(
  pageId: string,
  messageType: string | undefined,
  switchedTo: string | null,
): Entrance {
  // The same page again with the server's error: its field shakes, the page stays.
  if (messageType === "error") return "still";
  const tab = pageId === "login.ftl" ? "login" : pageId === "register.ftl" ? "register" : null;
  // The register tab is on the right: its form comes from the right, the login's from the left.
  if (tab !== null && switchedTo === tab) return tab === "register" ? "from-right" : "from-left";
  return "rise";
}

/**
 * The site's switcher (packages/i18n `locales` and `localeNames`): this order, each name in its
 * own language, whatever order the server lists the realm's languages in (it sorts by name).
 */
export const LANGUAGES = [
  { tag: "uz", name: "Oʻzbekcha" },
  { tag: "ru", name: "Русский" },
  { tag: "en", name: "English" },
] as const;

/** The switcher's links: our languages the realm offers, with the server's address for each. */
export function languageLinks(
  enabled: readonly { languageTag: string; href: string }[],
  current: string,
) {
  return LANGUAGES.flatMap(({ tag, name }) => {
    const offered = enabled.find((language) => language.languageTag === tag);
    return offered ? [{ tag, name, href: offered.href, current: tag === current }] : [];
  });
}

/**
 * Oʻzbekcha · Русский · English. A link reloads the page in that language (`kc_locale`); the
 * server keeps the choice for the session and, once the user is known, in their profile.
 */
function LanguageSwitcher({ i18n }: { i18n: I18n }) {
  const links = languageLinks(i18n.enabledLanguages, i18n.currentLanguage.languageTag);
  if (links.length < 2) return null;
  return (
    <nav aria-label={i18n.msgStr("ksLanguage")} className="absolute top-1 right-3">
      <ul className="m-0 flex list-none p-0">
        {links.map(({ tag, name, href, current }) => (
          <li key={tag}>
            <a
              href={href}
              lang={tag}
              hrefLang={tag}
              aria-current={current ? "true" : undefined}
              className={cn(
                "text-13 flex min-h-11 items-center px-3 transition-colors",
                current ? "text-fg font-semibold" : "text-subtle hover:text-fg",
              )}
            >
              {name}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Where "back to the site" and the logo lead: the app that asked for the sign-in, else the site. */
export function siteUrl(kcContext: KcContext): string | undefined {
  const client = kcContext.client as { baseUrl?: string } | undefined;
  return client?.baseUrl || kcContext.properties.KUBESEC_WEB_URL || undefined;
}

/**
 * Auth.dc.html: brand panel on the left, the current form state on the right. The same markup
 * as apps/web/app/(auth)/layout.tsx, so the two cannot be told apart.
 *
 * Every page is a new document. The form column rises when a page opens; after a switch between
 * the "Kirish" and "Roʻyxatdan oʻtish" tabs the tabs stay and the form slides in from the side of
 * the tab that was chosen; a page shown again with the server's error does not move (its field
 * shakes instead). Reduced motion: no rise, a short fade for the switch.
 */
export function Layout({
  kcContext,
  i18n,
  title,
  tabs,
  children,
}: {
  kcContext: KcContext;
  i18n: I18n;
  /** Browser tab title of the page (the site name is appended). */
  title?: string;
  /** The Kirish / Roʻyxatdan oʻtish tabs, above the form (they stay still on a switch). */
  tabs?: ReactNode;
  children: ReactNode;
}) {
  const { msg, msgStr } = i18n;
  const home = kcContext.properties.KUBESEC_WEB_URL || siteUrl(kcContext);

  useEffect(() => {
    document.title = title ? `${title} — ${msgStr("ksSite")}` : msgStr("ksSite");
    document.documentElement.lang = i18n.currentLanguage.languageTag;
  }, [title, msgStr, i18n.currentLanguage.languageTag]);

  const comeIn = entrance(kcContext.pageId, kcContext.message?.type, switchedTo);
  const slide = comeIn === "from-left" || comeIn === "from-right";

  const logo = <Logo size="2xl" />;
  return (
    <div className="flex min-h-screen flex-wrap">
      <aside className="border-line bg-surface box-content flex min-w-0 flex-[1_1_480px] flex-col justify-between gap-10 border-r p-12">
        {home ? (
          <a href={home} aria-label={msgStr("ksLogoHome")} className="self-start">
            {logo}
          </a>
        ) : (
          <span className="self-start">{logo}</span>
        )}
        <div className="flex max-w-[520px] flex-col gap-5">
          <p className="font-heading text-44 text-fg m-0 leading-[1.1] font-bold">
            {msg("ksPanelTitle")}
          </p>
          <TerminalOutput boxed size="xs" className="p-5 leading-[1.8]">
            <Prompt>$</Prompt> kubesec login{"\n"}
            <span className="text-subtle">{msg("ksTerminalOpening")}</span>
            {"\n"}
            <span className="text-green">{msg("ksTerminalWelcome")}</span>
          </TerminalOutput>
        </div>
        <span className="text-13 text-subtle">{msg("ksCopyright")}</span>
      </aside>
      <main className="relative box-content flex min-w-0 flex-[1_1_480px] items-center justify-center px-6 py-12">
        <LanguageSwitcher i18n={i18n} />
        <div
          className={cn(
            "flex w-full max-w-[420px] flex-col gap-5",
            comeIn === "rise" && "motion-up",
          )}
        >
          {tabs}
          <div
            data-state={slide ? "active" : undefined}
            style={
              slide
                ? ({ "--ks-shift": comeIn === "from-right" ? "16px" : "-16px" } as CSSProperties)
                : undefined
            }
            className={cn("flex flex-col gap-5", slide && "motion-swap")}
          >
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
