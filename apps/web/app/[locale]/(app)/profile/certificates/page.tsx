import { Button, CertificateCard, Stagger } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { LearnerHeader } from "@/components/app/learner-header";
import { EmptyLink, EmptyResults } from "@/components/empty-results";
import { CopyVerifyLink } from "@/components/profile/copy-verify-link";
import { load } from "@/lib/api";
import { contentLang } from "@/lib/content-lang";
import { formatters } from "@/lib/format";
import { routes } from "@/lib/routes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("certificates");
  return { title: t("title") };
}

/** Certificates.dc.html — /profile/certificates */
export default async function CertificatesPage() {
  const [t, te, f] = await Promise.all([
    getTranslations("certificates"),
    getTranslations("empty"),
    getLocale().then(formatters),
  ]);
  const certificates = await load((api) => api.GET("/api/v1/me/certificates"));
  const verifyUrl = certificates[0]?.verifyUrl;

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
        {certificates.length === 0 ? (
          <EmptyResults
            title={t("empty")}
            description={t("emptyText")}
            action={<EmptyLink href={routes.courses}>{te("browseCatalog")}</EmptyLink>}
          />
        ) : null}
        <Stagger asChild>
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(340px,100%),1fr))] gap-[18px] p-0">
            {certificates.map((cert) => (
              <li key={cert.id} className="flex">
                <CertificateCard
                  className="flex-1"
                  headingLevel={2}
                  title={<span lang={contentLang(cert)}>{cert.courseTitle}</span>}
                  meta={t("meta", { id: cert.code, date: f.date(cert.issuedAt) })}
                  verifiedLabel={t("verified")}
                  actions={
                    <>
                      {cert.pdfUrl ? (
                        <Button asChild>
                          <a href={cert.pdfUrl}>
                            {t("pdfDownload")}
                            <span className="sr-only">
                              : <span lang={contentLang(cert)}>{cert.courseTitle}</span>
                            </span>
                          </a>
                        </Button>
                      ) : (
                        <Button disabled>{t("pdfPending")}</Button>
                      )}
                      <CopyVerifyLink text={cert.verifyUrl} label={t("share")} />
                    </>
                  }
                />
              </li>
            ))}
          </ul>
        </Stagger>
        {verifyUrl ? (
          <div className="border-line-strong bg-surface flex flex-wrap items-center justify-between gap-3 rounded-xl border px-6 py-5">
            <p className="text-15 text-body m-0">
              {t("verifyText")}{" "}
              <span className="text-accent-hover font-mono [overflow-wrap:anywhere]">
                {verifyUrl}
              </span>
            </p>
            <CopyVerifyLink text={verifyUrl} label={t("copy")} />
          </div>
        ) : null}
      </main>
    </>
  );
}
