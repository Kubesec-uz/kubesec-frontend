import { formatDate, formatSum } from "@kubesec/api-client/format";
import { Button, Card } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import type { ReactNode } from "react";
import { LearnerHeader } from "@/components/app/learner-header";
import { accountConsoleUrl } from "@/lib/account";
import { ProfileForm } from "@/components/settings/profile-form";
import { SettingSwitch } from "@/components/settings/setting-switch";
import { savePreference, setProfilePublic } from "@/lib/actions/account";
import { load } from "@/lib/api";
import { signOutAction } from "@/lib/auth-actions";
import { routes } from "@/lib/routes";

const control = "touch-target min-h-10 px-[15px] py-0 text-14 font-medium";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings");
  return { title: t("title") };
}

/**
 * Settings.dc.html — /settings. Password, 2FA and sessions open Keycloak's account console;
 * "Tarifni o'zgartirish" opens /pricing. The API cannot delete accounts, so that card leads to
 * the contact section (docs/decisions.md).
 */
export default async function SettingsPage() {
  const [me, settings, preferences, subscription, t, tc] = await Promise.all([
    load((api) => api.GET("/api/v1/me")),
    load((api) => api.GET("/api/v1/me/settings")),
    load((api) => api.GET("/api/v1/me/notification-preferences")),
    load((api) => api.GET("/api/v1/me/subscription")),
    getTranslations("settings"),
    getTranslations("common"),
  ]);
  const signingIn = accountConsoleUrl("/account-security/signing-in") ?? undefined;
  const devices = accountConsoleUrl("/account-security/device-activity") ?? undefined;
  const { status, currentPeriodEnd, priceTiyin } = subscription;
  // An expired subscription still says which plan it was.
  const plan =
    status === "expired" ? (subscription.paidPlan ?? subscription.plan) : subscription.plan;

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
          <ProfileForm me={me} />
        </SettingsCard>

        <SettingsCard id="settings-security" title={t("security")}>
          <Row
            title={t("password")}
            text={t("passwordText")}
            action={
              <Button asChild variant="outline" className={control}>
                <a href={signingIn}>{t("change")}</a>
              </Button>
            }
          />
          <Row
            title={t("twoFactor")}
            text={t("twoFactorText")}
            action={
              <Button asChild variant="outline" className={control}>
                <a href={signingIn}>{t("enable")}</a>
              </Button>
            }
          />
          <Row
            title={t("sessions")}
            text={t("sessionsText")}
            action={
              <Button asChild variant="outline" className={control}>
                <a href={devices}>{t("manage")}</a>
              </Button>
            }
          />
          <Row
            id="setting-public"
            title={t("public")}
            text={t("publicText")}
            action={
              <SettingSwitch
                on={settings.profilePublic}
                save={setProfilePublic}
                labelId="setting-public"
              />
            }
          />
          <Row
            title={t("signOut")}
            text={t("signOutText")}
            action={
              <form action={signOutAction}>
                <Button type="submit" variant="outline" className={control}>
                  {t("signOut")}
                </Button>
              </form>
            }
          />
        </SettingsCard>

        <SettingsCard id="settings-notifications" title={t("notifications")}>
          {preferences.map((pref) => (
            <Row
              key={pref.key}
              id={`pref-${pref.key}`}
              title={t(`toggles.${pref.key}.label`)}
              text={t(`toggles.${pref.key}.text`)}
              action={
                <SettingSwitch
                  on={pref.email}
                  save={async (email) => {
                    "use server";
                    return savePreference({ ...pref, email });
                  }}
                  labelId={`pref-${pref.key}`}
                />
              }
            />
          ))}
        </SettingsCard>

        <SettingsCard id="settings-subscription" title={t("subscription")}>
          <Row
            title={t(`planStatuses.${status}`, { plan: tc(`plans.${plan}`) })}
            text={
              currentPeriodEnd && priceTiyin != null
                ? t("paidUntil", {
                    date: formatDate(currentPeriodEnd),
                    price: formatSum(priceTiyin),
                  })
                : t("noPayment")
            }
            action={
              <div className="flex flex-wrap gap-2.5">
                <Button asChild variant="outline" className={control}>
                  <Link href={routes.pricing}>{t("changePlan")}</Link>
                </Button>
                <Button asChild variant="outline" className={control}>
                  <Link href={routes.payments}>{t("payments")}</Link>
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
            <Button
              asChild
              variant="danger-outline"
              className={`${control} border-danger font-semibold`}
            >
              <Link href={`${routes.about}#contact`}>{t("deleteContact")}</Link>
            </Button>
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
