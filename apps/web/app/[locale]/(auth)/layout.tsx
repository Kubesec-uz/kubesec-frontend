import { Logo, Prompt, TerminalOutput } from "@kubesec/ui";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { ReactNode } from "react";

/** Auth.dc.html: brand panel on the left, the current form state on the right. No header. */
export default async function AuthLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations("auth");
  const tc = await getTranslations("common");
  return (
    <div className="flex min-h-screen flex-wrap">
      <aside className="border-line bg-surface box-content flex min-w-0 flex-[1_1_480px] flex-col justify-between gap-10 border-r p-12">
        <Link href="/" aria-label={tc("logoHome")} className="self-start">
          <Logo size="2xl" />
        </Link>
        <div className="flex max-w-[520px] flex-col gap-5">
          <p className="font-heading text-44 text-fg m-0 leading-[1.1] font-bold">
            {t("panelTitle")}
          </p>
          <TerminalOutput boxed size="xs" className="p-5 leading-[1.8]">
            <Prompt>$</Prompt> kubesec login{"\n"}
            <span className="text-subtle">→ {t("terminalOpening")}</span>
            {"\n"}
            <span className="text-green">✓ {t("terminalWelcome")}</span>
          </TerminalOutput>
        </div>
        <span className="text-13 text-subtle">{t("copyright")}</span>
      </aside>
      {/* On a phone the last button ends above the feedback button (D-19.97). */}
      <main className="box-content flex min-w-0 flex-[1_1_480px] items-center justify-center px-6 pt-12 pb-20 lg:pb-12">
        <div className="motion-up flex w-full max-w-[420px] flex-col gap-5">{children}</div>
      </main>
    </div>
  );
}
