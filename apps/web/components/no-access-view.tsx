import { Button, Comment, Prompt, TerminalOutput, Warn } from "@kubesec/ui";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { PageGlow } from "@/components/page-glow";
import { routes } from "@/lib/routes";

/**
 * A page the signed-in user may not open (the teacher's studio for a learner). Not designed: the
 * 404 board's layout with "403". `text` says who the page is for; the first button leads to where
 * this user can go instead.
 */
export async function NoAccessView({
  text,
  next,
}: {
  text: string;
  next: { href: string; label: string };
}) {
  const [t, tn] = await Promise.all([getTranslations("noAccess"), getTranslations("notFound")]);
  return (
    <>
      <PageGlow />
      <main className="max-w-narrow mx-auto box-content flex flex-wrap items-center gap-14 px-6 py-24">
        <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-5">
          <span className="font-heading text-120 text-accent leading-none font-bold">
            {t("code")}
          </span>
          <h1 className="font-heading text-36 text-fg m-0 font-bold">{t("title")}</h1>
          <p className="text-17 text-muted m-0 leading-[1.6]">{text}</p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg" className="px-[21px] py-[13px]">
              <Link href={next.href}>{next.label}</Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="text-body-alt px-5 py-[13px]">
              <Link href={routes.home}>{t("home")}</Link>
            </Button>
          </div>
        </div>
        <TerminalOutput
          size="lg"
          className="rounded-card border-line bg-code motion-float box-content min-w-0 flex-[1_1_420px] border p-6"
        >
          <Prompt>$</Prompt> kubectl auth can-i open page{"\n"}
          <Warn>no</Warn>
          {"\n\n"}
          <Prompt>$</Prompt> kubectl get page / <Comment># {tn("terminal.home")}</Comment>
        </TerminalOutput>
      </main>
    </>
  );
}
