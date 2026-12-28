import { Button } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { routes } from "@/lib/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("notFound");
  return { title: t("title") };
}

/** The panel's not-found texts without its sidebar, which needs a session; on /signin's ground. */
export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <main className="bg-gradient-glow-page-soft flex min-h-screen flex-col items-center justify-center gap-5 bg-no-repeat px-6 py-14 text-center">
      <h1 className="font-heading text-28 text-fg m-0 font-bold">{t("title")}</h1>
      <p className="text-15 text-muted m-0 leading-[1.6]">{t("text")}</p>
      <Button asChild>
        <Link href={routes.overview}>{t("home")}</Link>
      </Button>
    </main>
  );
}
