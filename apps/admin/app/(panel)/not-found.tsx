import { AdminPageHeader, Button, Comment, Good, Prompt, TerminalOutput, Warn } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { routes } from "@/lib/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("notFound");
  return { title: t("title") };
}

/**
 * No admin 404 is designed: the site's NotFound copy and terminal in the admin page column
 * (also the "Jonli darslar" page until Phase 6).
 */
export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <>
      <AdminPageHeader
        title={t("title")}
        subtitle={t("text")}
        actions={
          <Button asChild>
            <Link href={routes.overview}>{t("home")}</Link>
          </Button>
        }
      />
      {/* The illustration floats once, like the landing's cards; reduced motion: still. */}
      <TerminalOutput className="rounded-card border-line bg-code motion-float box-content border p-6">
        <Prompt>$</Prompt> kubectl get page /siz-qidirgan-sahifa{"\n"}
        <Warn>Error from server (NotFound):</Warn>
        {"\n"}
        <Warn>{'pages "siz-qidirgan-sahifa" not found'}</Warn>
        {"\n\n"}
        <Prompt>$</Prompt> kubectl get page / <Comment># {t("homeComment")}</Comment>
        {"\n"}
        <Good>{"NAME   STATUS   AGE"}</Good>
        {"\n"}
        <Good>{"home   Ready    ∞"}</Good>
      </TerminalOutput>
    </>
  );
}
