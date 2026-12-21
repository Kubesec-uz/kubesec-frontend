import { Button, Card } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { LearnerHeader } from "@/components/app/learner-header";
import { JoinInvite } from "@/components/classes/join-invite";
import { load } from "@/lib/api";
import { contentLang } from "@/lib/content-lang";
import { normalizeCode } from "@/lib/classroom";
import { codeParam } from "@/lib/params";
import { routes } from "@/lib/routes";

type Params = Promise<{ code: string }>;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("classes.invitePage");
  return { title: t("title") };
}

/** The invite link's page: who is asking, a preview of the class and the join button. */
export default async function JoinPage({ params }: { params: Params }) {
  const code = normalizeCode(codeParam((await params).code));
  const [t, preview] = await Promise.all([
    getTranslations("classes.invitePage"),
    load((api) => api.GET("/api/v1/classes/join/{code}", { params: { path: { code } } })),
  ]);
  return (
    <>
      <div className="bg-app-hero">
        <LearnerHeader />
        <main className="max-w-page mx-auto box-content flex justify-center px-6 pt-12 pb-20">
          <Card
            tone="surface"
            radius="large"
            className="flex w-full max-w-[480px] flex-col gap-4 p-8"
          >
            <p className="text-12 tracking-8 text-subtle m-0 font-semibold">{t("eyebrow")}</p>
            <h1 lang={contentLang(preview)} className="font-heading text-28 text-fg m-0 font-bold">
              {preview.name}
            </h1>
            <p className="text-15 text-muted m-0">
              {[preview.ownerName, t("students", { n: preview.students })]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {preview.member ? (
              <>
                <p role="status" className="text-14 text-green-light m-0">
                  {t("already")}
                </p>
                <Button asChild>
                  <Link href={routes.classPage(preview.id)}>{t("open")}</Link>
                </Button>
              </>
            ) : (
              <JoinInvite code={code} />
            )}
          </Card>
        </main>
      </div>
    </>
  );
}
