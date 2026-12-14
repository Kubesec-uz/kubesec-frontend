import { Button, CertificateCard } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LearnerHeader } from "@/components/app/learner-header";
import { CopyLinkButton } from "@/components/profile/copy-link-button";
import { certificateVerifyUrl, certificates } from "@/lib/mock/profile";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("certificates");
  return { title: t("title") };
}

/** Certificates.dc.html — /profile/certificates */
export default async function CertificatesPage() {
  const t = await getTranslations("certificates");

  return (
    <>
      <div className="bg-app-hero">
        <LearnerHeader />
        <section
          aria-labelledby="certificates-title"
          className="max-w-page mx-auto box-content flex flex-col gap-1.5 px-6 pt-6 pb-8"
        >
          <h1 id="certificates-title" className="font-heading text-32 text-fg m-0 font-bold">
            {t("title")}
          </h1>
          <p className="text-16 text-muted m-0">{t("subtitle")}</p>
        </section>
      </div>
      <main className="max-w-page mx-auto box-content flex flex-col gap-5 px-6 pt-2 pb-16">
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(340px,100%),1fr))] gap-[18px] p-0">
          {certificates.map((cert) => (
            <li key={cert.title} className="flex">
              <CertificateCard
                className="flex-1"
                headingLevel={2}
                title={cert.title}
                meta={t("meta", { id: cert.id, date: cert.date })}
                verifiedLabel={t("verified")}
                actions={
                  <>
                    <Button asChild>
                      <a href={cert.pdfUrl} aria-label={`${t("pdfDownload")}: ${cert.title}`}>
                        {t("pdfDownload")}
                      </a>
                    </Button>
                    <Button asChild variant="outline" className="px-[22px] font-normal">
                      <a href={cert.shareUrl} aria-label={`${t("share")}: ${cert.title}`}>
                        {t("share")}
                      </a>
                    </Button>
                  </>
                }
              />
            </li>
          ))}
        </ul>
        <div className="border-line-strong bg-surface flex flex-wrap items-center justify-between gap-3 rounded-xl border px-6 py-5">
          <p className="text-15 text-body m-0">
            {t("verifyText")}{" "}
            <span className="text-accent-hover font-mono [overflow-wrap:anywhere]">
              {certificateVerifyUrl}
            </span>
          </p>
          <CopyLinkButton text={certificateVerifyUrl} label={t("copy")} copiedLabel={t("copied")} />
        </div>
      </main>
    </>
  );
}
