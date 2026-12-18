import { Logo, Prompt, TerminalOutput } from "@kubesec/ui/core";
import { useEffect, type ReactNode } from "react";
import type { KcContext } from "../KcContext";
import type { I18n } from "../i18n";

/** Where "back to the site" and the logo lead: the app that asked for the sign-in, else the site. */
export function siteUrl(kcContext: KcContext): string | undefined {
  const client = kcContext.client as { baseUrl?: string } | undefined;
  return client?.baseUrl || kcContext.properties.KUBESEC_WEB_URL || undefined;
}

/**
 * Auth.dc.html: brand panel on the left, the current form state on the right. The same markup
 * as apps/web/app/(auth)/layout.tsx, so the two cannot be told apart.
 */
export function Layout({
  kcContext,
  i18n,
  title,
  children,
}: {
  kcContext: KcContext;
  i18n: I18n;
  /** Browser tab title of the page (the site name is appended). */
  title?: string;
  children: ReactNode;
}) {
  const { msg, msgStr } = i18n;
  const home = kcContext.properties.KUBESEC_WEB_URL || siteUrl(kcContext);

  useEffect(() => {
    document.title = title ? `${title} — ${msgStr("ksSite")}` : msgStr("ksSite");
    document.documentElement.lang = i18n.currentLanguage.languageTag;
  }, [title, msgStr, i18n.currentLanguage.languageTag]);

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
      <main className="box-content flex min-w-0 flex-[1_1_480px] items-center justify-center px-6 py-12">
        <div className="flex w-full max-w-[420px] flex-col gap-5">{children}</div>
      </main>
    </div>
  );
}
