import { formatDate } from "@kubesec/api-client/format";
import { Badge, LogoMark } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageGlow } from "@/components/page-glow";
import { load } from "@/lib/api";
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
  const t = await getTranslations("certificates.check");
  const certificate = await load((api) =>
    api.GET("/api/v1/certificates/verify/{code}", { params: { path: { code } } }),
  );
  const rows = [
    [t("holder"), certificate.holderName],
    [t("course"), certificate.courseTitle],
    [t("issued"), formatDate(certificate.issuedAt)],
    [t("code"), certificate.code],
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
            {rows.map(([label, value]) => (
              <div key={label} className="flex flex-col gap-1">
                <dt className="text-13 text-muted">{label}</dt>
                <dd className="text-17 text-fg m-0 font-semibold break-words">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
    </>
  );
}
