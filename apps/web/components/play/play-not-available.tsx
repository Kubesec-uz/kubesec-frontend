import { getTranslations } from "next-intl/server";
import { LearnerHeader } from "@/components/app/learner-header";
import { NotAvailable } from "@/components/not-available";

/** /play without the sample data: the header and an honest empty state. */
export async function PlayNotAvailable() {
  const t = await getTranslations("nav");
  return (
    <>
      <div className="bg-app-hero-success">
        <LearnerHeader />
        <div className="max-w-page mx-auto box-content px-6 pt-6 pb-8">
          <h1 className="font-heading text-32 text-fg m-0 font-bold">{t("practice")}</h1>
        </div>
      </div>
      <main className="max-w-page mx-auto box-content px-6 pt-7 pb-16">
        <NotAvailable />
      </main>
    </>
  );
}
