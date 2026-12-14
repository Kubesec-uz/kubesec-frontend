import { Button, Eyebrow, FaqItem, PricingCard } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { PageGlow } from "@/components/page-glow";
import { routes } from "@/lib/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pricing");
  return { title: t("title") };
}

const PLANS = [
  // "Pro'ga o'tish" opens checkout; the design links every CTA to Auth (see docs/decisions.md).
  { key: "free", href: routes.register, featured: false },
  { key: "pro", href: routes.checkout, featured: true },
  { key: "team", href: routes.about, featured: false },
] as const;

/** Pricing.dc.html */
export default async function PricingPage() {
  const t = await getTranslations("pricing");
  const faq = t.raw("faq") as { q: string; a: string }[];
  return (
    <>
      <PageGlow />
      <main className="max-w-narrow mx-auto box-content flex flex-col gap-12 px-6 pt-16 pb-24">
        <header className="flex flex-col items-center gap-3.5 text-center">
          <Eyebrow>{t("eyebrow")}</Eyebrow>
          <h1 className="font-heading text-48 text-fg m-0 font-bold">{t("title")}</h1>
          <p className="text-18 text-muted m-0 max-w-[620px]">{t("lead")}</p>
        </header>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] items-start gap-5">
          {PLANS.map(({ key, href, featured }) => (
            <PricingCard
              key={key}
              name={t(`plans.${key}.name`)}
              price={t(`plans.${key}.price`)}
              features={t.raw(`plans.${key}.features`) as string[]}
              featured={featured}
              featuredLabel={t("featured")}
              headingLevel={2}
              action={
                <Button
                  asChild
                  size="block"
                  variant={featured ? "gradient" : "outline"}
                  className={featured ? "text-15 py-[13px]" : "text-15 text-body-alt"}
                >
                  <Link href={href}>{t(`plans.${key}.cta`)}</Link>
                </Button>
              }
            />
          ))}
        </div>
        <section
          aria-labelledby="faq-title"
          className="mx-auto flex w-full max-w-[820px] flex-col gap-3.5"
        >
          <h2
            id="faq-title"
            className="font-heading text-28 text-fg m-0 mb-1.5 text-center font-bold"
          >
            {t("faqTitle")}
          </h2>
          {faq.map((item) => (
            <FaqItem key={item.q} question={item.q}>
              {item.a}
            </FaqItem>
          ))}
        </section>
      </main>
    </>
  );
}
