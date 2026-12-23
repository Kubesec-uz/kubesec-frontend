import { Button, Eyebrow, FaqItem, PricingCard } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { getSessionUser } from "@/auth";
import { Link } from "@/i18n/navigation";
import { PageGlow } from "@/components/page-glow";
import { loadOptional } from "@/lib/api";
import { billingEnabled } from "@/lib/billing";
import { formatters } from "@/lib/format";
import { routes } from "@/lib/routes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pricing");
  return billingEnabled()
    ? { title: t("title"), description: t("lead") }
    : // Nothing to find here yet: search engines get the page back with its plans (D-19.54).
      { title: t("soon.title"), description: t("soon.lead"), robots: { index: false } };
}

const PLANS = [
  // "Pro'ga o'tish" opens checkout; the design links every CTA to Auth (see docs/decisions.md).
  { key: "free", href: routes.register, featured: false },
  { key: "pro", href: routes.checkout, featured: true },
  { key: "team", href: routes.about, featured: false },
] as const;

/**
 * The page while the deployment sells nothing (`KUBESEC_BILLING_ENABLED` off): the plans and their
 * prices are not announced yet, so it says "coming soon" and that the platform is free for now,
 * with one way on: sign up, or the courses for someone signed in (D-19.54).
 */
async function PricingSoon() {
  const [t, user] = await Promise.all([getTranslations("pricing"), getSessionUser()]);
  return (
    <>
      <PageGlow />
      <main className="max-w-narrow mx-auto box-content flex flex-col px-6 pt-16 pb-24">
        <header className="flex flex-col items-center gap-3.5 py-16 text-center">
          <Eyebrow>{t("eyebrow")}</Eyebrow>
          <h1 className="font-heading text-48 text-fg m-0 font-bold">{t("soon.title")}</h1>
          <p className="text-18 text-muted m-0 max-w-[620px]">{t("soon.lead")}</p>
          <Button asChild variant="gradient" className="text-15 mt-4">
            {user ? (
              <Link href={routes.courses}>{t("soon.courses")}</Link>
            ) : (
              <Link href={routes.register}>{t("soon.signUp")}</Link>
            )}
          </Button>
        </header>
      </main>
    </>
  );
}

/** Pricing.dc.html */
export default async function PricingPage() {
  if (!billingEnabled()) return <PricingSoon />;
  const t = await getTranslations("pricing");
  const tc = await getTranslations("common");
  const f = formatters(await getLocale());
  const faq = t.raw("faq") as { q: string; a: string }[];
  const plans = await loadOptional((api) => api.GET("/api/v1/plans"));
  const cards = PLANS.map((plan) => ({ ...plan, cta: t(`plans.${plan.key}.cta`) }));
  /** The monthly price; a plan without one is sold by agreement. */
  const price = (code: (typeof PLANS)[number]["key"]) => {
    if (code === "free") return f.money(0);
    if (!plans) return tc("noValue");
    const monthly = plans
      .find((plan) => plan.code === code)
      ?.prices.find(({ period }) => period === "monthly");
    return monthly ? t("perMonth", { price: f.money(monthly.amountTiyin) }) : t("onRequest");
  };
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
          {cards.map(({ key, href, cta, featured }) => (
            <PricingCard
              key={key}
              name={t(`plans.${key}.name`)}
              price={price(key)}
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
                  <Link href={href}>{cta}</Link>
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
