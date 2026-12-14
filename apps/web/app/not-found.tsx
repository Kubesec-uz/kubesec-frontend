import { Button, Comment, Good, Prompt, TerminalOutput, Warn } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { PageGlow } from "@/components/page-glow";
import { SiteHeader } from "@/components/site-header";
import { routes } from "@/lib/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("notFound");
  return { title: t("title") };
}

/** NotFound.dc.html — header, no footer. */
export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <div className="relative isolate min-h-screen">
      <PageGlow />
      <SiteHeader />
      <main className="max-w-narrow mx-auto box-content flex flex-wrap items-center gap-14 px-6 py-24">
        <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-5">
          <span className="font-heading text-120 text-accent leading-none font-bold">
            {t("code")}
          </span>
          <h1 className="font-heading text-36 text-fg m-0 font-bold">{t("title")}</h1>
          <p className="text-17 text-muted m-0 leading-[1.6]">{t("text")}</p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg" className="px-[21px] py-[13px]">
              <Link href={routes.home}>{t("home")}</Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="text-body-alt px-5 py-[13px]">
              <Link href={routes.courses}>{t("courses")}</Link>
            </Button>
          </div>
        </div>
        <TerminalOutput
          size="lg"
          className="rounded-card border-line bg-code box-content min-w-0 flex-[1_1_420px] border p-6"
        >
          <Prompt>$</Prompt> kubectl get page /siz-qidirgan-sahifa{"\n"}
          <Warn>Error from server (NotFound):</Warn>
          {"\n"}
          <Warn>{'pages "siz-qidirgan-sahifa" not found'}</Warn>
          {"\n\n"}
          <Prompt>$</Prompt> kubectl get page / <Comment># bosh sahifa</Comment>
          {"\n"}
          <Good>{"NAME   STATUS   AGE"}</Good>
          {"\n"}
          <Good>{"home   Ready    ∞"}</Good>
        </TerminalOutput>
      </main>
    </div>
  );
}
