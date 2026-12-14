import {
  Button,
  Card,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
  Field,
  Input,
  Switch,
} from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import type { ReactNode } from "react";
import { LearnerHeader } from "@/components/app/learner-header";
import { accountConsoleUrl } from "@/lib/account";
import { accountSettings, notificationPrefs } from "@/lib/mock/settings";
import { routes } from "@/lib/navigation";

/** The forms have no API yet: they post to no-op actions (agreed). */
async function saveProfile() {
  "use server";
}
async function deleteAccount() {
  "use server";
}

const control = "touch-target min-h-10 px-[15px] py-0 text-14 font-medium";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings");
  return { title: t("title") };
}

/**
 * Settings.dc.html — /settings. Password, 2FA and sessions open Keycloak's account console;
 * "Tarifni o'zgartirish" opens /pricing. The switches keep their state on the page only.
 */
export default async function SettingsPage() {
  const t = await getTranslations("settings");
  const account = accountConsoleUrl();
  const s = accountSettings;

  return (
    <>
      <div className="bg-app-hero">
        <LearnerHeader />
        <section
          aria-labelledby="settings-title"
          className="mx-auto box-content flex max-w-[900px] flex-col gap-1.5 px-6 pt-6 pb-8"
        >
          <h1 id="settings-title" className="font-heading text-32 text-fg m-0 font-bold">
            {t("title")}
          </h1>
          <p className="text-16 text-muted m-0">{t("subtitle")}</p>
        </section>
      </div>
      <main className="mx-auto box-content flex max-w-[900px] flex-col gap-[18px] px-6 pt-2 pb-16">
        <SettingsCard id="settings-personal" title={t("personal")}>
          <form action={saveProfile} className="flex flex-col gap-1.5">
            <div className="flex flex-wrap gap-4">
              <Field label={t("fields.name")} className="flex-[1_1_260px]">
                <Input name="name" autoComplete="name" defaultValue={s.name} />
              </Field>
              <Field label={t("fields.email")} className="flex-[1_1_260px]">
                <Input name="email" type="email" autoComplete="email" defaultValue={s.email} />
              </Field>
            </div>
            <div className="flex flex-wrap gap-4 pt-2.5">
              <Field label={t("fields.role")} className="flex-[1_1_260px]">
                <Input name="role" autoComplete="organization-title" defaultValue={s.role} />
              </Field>
              <Field label={t("fields.github")} className="flex-[1_1_260px]">
                <Input name="github" autoComplete="url" defaultValue={s.github} />
              </Field>
            </div>
            <Button type="submit" className="text-14 mt-3.5 min-h-11 self-start px-[21px] py-0">
              {t("save")}
            </Button>
          </form>
        </SettingsCard>

        <SettingsCard id="settings-security" title={t("security")}>
          <Row
            title={t("password")}
            text={t("passwordChanged", { date: s.passwordChanged })}
            action={
              <Button asChild variant="outline" className={control}>
                <a href={account}>{t("change")}</a>
              </Button>
            }
          />
          <Row
            title={t("twoFactor")}
            text={t("twoFactorText")}
            action={
              <Button asChild variant="outline" className={control}>
                <a href={account}>{t("enable")}</a>
              </Button>
            }
          />
          <Row
            title={t("sessions")}
            text={t("sessionsCount", { n: s.sessions })}
            action={
              <Button asChild variant="outline" className={control}>
                <a href={account}>{t("manage")}</a>
              </Button>
            }
          />
        </SettingsCard>

        <SettingsCard id="settings-notifications" title={t("notifications")}>
          {notificationPrefs.map((pref) => (
            <Row
              key={pref.key}
              id={`pref-${pref.key}`}
              title={t(`toggles.${pref.key}.label`)}
              text={t(`toggles.${pref.key}.text`)}
              action={
                <Switch
                  defaultChecked={pref.on}
                  aria-labelledby={`pref-${pref.key}`}
                  aria-describedby={`pref-${pref.key}-text`}
                />
              }
            />
          ))}
        </SettingsCard>

        <SettingsCard id="settings-subscription" title={t("subscription")}>
          <Row
            title={t("planStatus", { plan: s.plan })}
            text={t("nextPayment", { date: s.nextPayment, price: s.price })}
            action={
              <div className="flex flex-wrap gap-2.5">
                <Button asChild variant="outline" className={control}>
                  <Link href={routes.pricing}>{t("changePlan")}</Link>
                </Button>
                <Button asChild variant="outline" className={control}>
                  <a href={s.paymentsUrl}>{t("payments")}</a>
                </Button>
              </div>
            }
          />
        </SettingsCard>

        <Card
          tone="danger"
          radius="xl"
          asChild
          className="flex flex-wrap items-center justify-between gap-3 px-6 py-[22px]"
        >
          <section aria-labelledby="settings-delete">
            <span className="flex flex-col gap-[3px]">
              <h2 id="settings-delete" className="text-15 text-danger m-0 font-semibold">
                {t("deleteTitle")}
              </h2>
              <span className="text-13 text-body">{t("deleteText")}</span>
            </span>
            <Dialog>
              <DialogTrigger asChild>
                <Button
                  variant="danger-outline"
                  className={`${control} border-danger font-semibold`}
                >
                  {t("delete")}
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogTitle>{t("deleteConfirmTitle")}</DialogTitle>
                <DialogDescription>{t("deleteText")}</DialogDescription>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="outline" size="md">
                      {t("cancel")}
                    </Button>
                  </DialogClose>
                  <form action={deleteAccount}>
                    <Button type="submit" variant="danger-solid" size="md" shape="rounded">
                      {t("deleteConfirm")}
                    </Button>
                  </form>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </section>
        </Card>
      </main>
    </>
  );
}

function SettingsCard({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <Card radius="xl" asChild className="flex flex-col gap-1.5 px-6 py-[22px]">
      <section aria-labelledby={id}>
        <h2 id={id} className="font-heading text-20 text-fg m-0 mb-2 font-bold">
          {title}
        </h2>
        {children}
      </section>
    </Card>
  );
}

/** Title + note on the left, control on the right, a rule above (design 14px rows). */
function Row({
  id,
  title,
  text,
  action,
}: {
  id?: string;
  title: string;
  text: string;
  action: ReactNode;
}) {
  return (
    <div className="border-line flex flex-wrap items-center justify-between gap-3 border-t py-3.5">
      <span className="flex flex-col gap-[3px]">
        <span id={id} className="text-15 text-fg font-medium">
          {title}
        </span>
        <span id={id ? `${id}-text` : undefined} className="text-13 text-subtle">
          {text}
        </span>
      </span>
      {action}
    </div>
  );
}
