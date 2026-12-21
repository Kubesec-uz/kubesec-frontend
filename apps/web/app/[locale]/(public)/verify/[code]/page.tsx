import { Badge, LogoMark } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { PageGlow } from "@/components/page-glow";
import { load } from "@/lib/api";
import { contentLang } from "@/lib/content-lang";
import { formatters } from "@/lib/format";
import { codeParam } from "@/lib/params";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("certificates.check");
  return { title: t("title"), robots: { index: false } };
}

/**
 * /verify/[code]: the public check of a certificate, opened by the QR code of the PDF. Not
 * designed; built from the certificate card.
 */
export default async function VerifyCertificatePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const code = codeParam((await params).code);
  const [t, f] = await Promise.all([
    getTranslations("certificates.check"),
    getLocale().then(formatters),
  ]);
  const certificate = await load((api) =>
    api.GET("/api/v1/certificates/verify/{code}", { params: { path: { code } } }),
  );
  // The course's title is content: it keeps its language (D-19.41).
  const rows: { label: string; value: string; lang?: string }[] = [
    { label: t("holder"), value: certificate.holderName },
    { label: t("course"), value: certificate.courseTitle, lang: contentLang(certificate) },
    { label: t("issued"), value: f.date(certificate.issuedAt) },
    { label: t("code"), value: certificate.code },
  ];

  return (
    <>
      <PageGlow />
      <main className="mx-auto box-content flex max-w-[620px] flex-col gap-6 px-6 pt-14 pb-24">
        <h1 className="font-heading text-38 text-fg m-0 font-bold">{t("title")}</h1>
        <section className="border-line-accent bg-gradient-certificate flex flex-col gap-5 rounded-xl border p-7">
          <div className="flex items-center justify-between gap-3">
            <LogoMark size="xl" />
            <Badge variant="soft" tone={certificate.valid ? "green" : "danger"} size="md">
              {t(certificate.valid ? "valid" : "revoked")}
            </Badge>
          </div>
          <dl className="m-0 flex flex-col gap-4">
            {rows.map(({ label, value, lang }) => (
              <div key={label} className="flex flex-col gap-1">
                <dt className="text-13 text-muted">{label}</dt>
                <dd lang={lang} className="text-17 text-fg m-0 font-semibold break-words">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
    </>
  );
}
