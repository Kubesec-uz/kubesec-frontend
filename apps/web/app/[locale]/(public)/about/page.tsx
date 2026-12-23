import { Button, cardVariants, cn, Field, Input, PageBlocks, Textarea } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { cache } from "react";
import { PageGlow } from "@/components/page-glow";
import { loadOptional } from "@/lib/api";
import { aboutBlocks } from "@/lib/content/about";
import { contact } from "@/lib/content/contact";
import { mocksEnabled } from "@/lib/mocks";

/**
 * The page as the admin app published it (step 20): in the page's language, or the Uzbek one
 * with `localeFallback`. `null` when the API has no such page or does not answer; the page is
 * then drawn from the catalogue. Asked for once per request (metadata and page).
 */
const loadAbout = cache(() =>
  loadOptional((api) => api.GET("/api/v1/pages/{slug}", { params: { path: { slug: "about" } } })),
);

/** Where this app serves an uploaded image (app/api/media/[id]/route.ts). */
const mediaUrl = (id: string) => `/api/media/${id}`;

export async function generateMetadata(): Promise<Metadata> {
  const [page, t] = await Promise.all([loadAbout(), getTranslations("about")]);
  if (page) return { title: page.title, description: page.description || undefined };
  return { title: t("title"), description: t("lead") };
}

/** The contact form has no API: it is only shown with the sample screens (lib/mocks.ts). */
async function sendMessage() {
  "use server";
}

/**
 * About.dc.html: the content (hero, values, team, whatever the admin app publishes) as blocks,
 * then the contact section (#contact), which is a fixed part of the page and not content.
 */
export default async function AboutPage() {
  const [page, t] = await Promise.all([loadAbout(), getTranslations("about")]);
  const contacts = [
    t("contacts.email", { value: contact.email }),
    t("contacts.telegram", { value: contact.telegram }),
    t("contacts.address"),
  ];
  const blocks = (
    <PageBlocks
      blocks={
        page?.blocks ??
        aboutBlocks({
          eyebrow: t("eyebrow"),
          title: t("title"),
          lead: t("lead"),
          values: t.raw("values") as { title: string; text: string }[],
          teamTitle: t("teamTitle"),
          memberName: t("memberName"),
          memberRole: t("memberRole"),
        })
      }
      labels={{ photo: t("photo") }}
      mediaUrl={mediaUrl}
      // Published content says its language when it is not the page's (D-19.41).
      lang={page?.localeFallback ? page.locale : undefined}
    />
  );

  return (
    <>
      <PageGlow />
      <main className="max-w-narrow mx-auto box-content flex flex-col gap-[72px] px-6 pt-16 pb-24">
        {page?.localeFallback ? (
          <div className="flex flex-col gap-8">
            <p
              role="note"
              className={cn(
                cardVariants({ tone: "warning", radius: "md" }),
                "text-14 text-body m-0 self-start px-4 py-3",
              )}
            >
              {t("fallback")}
            </p>
            {blocks}
          </div>
        ) : (
          blocks
        )}

        <section
          id="contact"
          aria-labelledby="contact-title"
          className="rounded-card-large border-line bg-surface flex scroll-mt-6 flex-wrap gap-10 border p-10"
        >
          <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
            <span className="text-13 text-accent font-mono">{t("contactEyebrow")}</span>
            <h2 id="contact-title" className="font-heading text-32 text-fg m-0 font-bold">
              {t("contactTitle")}
            </h2>
            <p className="text-16 text-subtle m-0 leading-[1.6]">{t("contactText")}</p>
            <ul className="text-15 text-body m-0 flex list-none flex-col gap-2.5 p-0">
              {contacts.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
          {mocksEnabled ? (
            <form action={sendMessage} className="flex min-w-0 flex-[1_1_380px] flex-col gap-4">
              <Field label={t("name")}>
                <Input tone="card" name="name" type="text" autoComplete="name" />
              </Field>
              <Field label={t("email")}>
                <Input tone="card" name="email" type="email" autoComplete="email" />
              </Field>
              <Field label={t("message")}>
                <Textarea tone="card" name="message" rows={5} />
              </Field>
              <Button type="submit" size="lg" className="min-h-12 self-start px-[23px] py-0">
                {t("send")}
              </Button>
            </form>
          ) : null}
        </section>
      </main>
    </>
  );
}
