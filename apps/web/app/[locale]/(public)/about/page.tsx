import { Button, Field, Input, Textarea } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageGlow } from "@/components/page-glow";
import { aboutTeam } from "@/lib/content/about";
import { contact } from "@/lib/content/contact";
import { mocksEnabled } from "@/lib/mocks";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("about");
  return { title: t("title"), description: t("lead") };
}

/** The contact form has no API: it is only shown with the sample screens (lib/mocks.ts). */
async function sendMessage() {
  "use server";
}

const card = "rounded-card border border-line bg-card p-6";

/** About.dc.html — mission, values, team, contact (#contact). */
export default async function AboutPage() {
  const t = await getTranslations("about");
  const values = t.raw("values") as { title: string; text: string }[];
  const contacts = [
    t("contacts.email", { value: contact.email }),
    t("contacts.telegram", { value: contact.telegram }),
    t("contacts.address"),
  ];

  return (
    <>
      <PageGlow />
      <main className="max-w-narrow mx-auto box-content flex flex-col gap-[72px] px-6 pt-16 pb-24">
        <section className="flex max-w-[820px] flex-col gap-4">
          <span className="text-13 text-accent font-mono">{t("eyebrow")}</span>
          <h1 className="font-heading text-52 text-fg max-sm:text-40 m-0 leading-[1.1] font-bold">
            {t("title")}
          </h1>
          <p className="text-18 text-subtle m-0 leading-[1.7]">{t("lead")}</p>
        </section>

        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))] gap-5 p-0">
          {values.map((value) => (
            <li key={value.title} className={`flex flex-col gap-2.5 ${card}`}>
              <h2 className="font-heading text-20 text-fg m-0 font-semibold">{value.title}</h2>
              <p className="text-15 text-subtle m-0 leading-[1.6]">{value.text}</p>
            </li>
          ))}
        </ul>

        <section aria-labelledby="team" className="flex flex-col gap-6">
          <h2 id="team" className="font-heading text-32 text-fg m-0 font-bold">
            {t("teamTitle")}
          </h2>
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(220px,100%),1fr))] gap-5 p-0">
            {aboutTeam.map((slot) => (
              <li key={slot} className={`flex flex-col items-center gap-3 text-center ${card}`}>
                <span className="bg-line-accent text-12 text-accent-pale flex size-24 items-center justify-center rounded-full">
                  {t("photo")}
                </span>
                <span className="text-17 text-fg font-semibold">{t("memberName")}</span>
                <span className="text-14 text-subtle">{t("memberRole")}</span>
              </li>
            ))}
          </ul>
        </section>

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
