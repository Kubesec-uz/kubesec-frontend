import { Button, Field, Input, SegmentedNav, SegmentedNavLink } from "@kubesec/ui";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { identityProviderAction, loginAction, registerAction } from "@/lib/auth-actions";
import { routes } from "@/lib/navigation";

const IDP_BUTTON =
  "min-w-[188px] flex-1 rounded-md border border-line-strong p-[13px] text-center text-15 text-body-alt transition-colors hover:border-line-stronger hover:text-fg";

/** Auth.dc.html "login" and "register" states (separate routes, same form). */
export async function AccountForm({ mode }: { mode: "login" | "register" }) {
  const t = await getTranslations("auth");
  const login = mode === "login";

  return (
    <form action={login ? loginAction : registerAction} className="flex flex-col gap-5">
      <SegmentedNav>
        <SegmentedNavLink active={login}>
          <Link href={routes.login}>{t("tabs.login")}</Link>
        </SegmentedNavLink>
        <SegmentedNavLink active={!login}>
          <Link href={routes.register}>{t("tabs.register")}</Link>
        </SegmentedNavLink>
      </SegmentedNav>
      <h1 className="font-heading text-30 text-fg m-0 font-bold">
        {login ? t("loginTitle") : t("registerTitle")}
      </h1>
      {login ? null : (
        <Field label={t("name")}>
          <Input tone="card" name="name" autoComplete="name" placeholder={t("namePlaceholder")} />
        </Field>
      )}
      <Field label={t("email")}>
        <Input
          tone="card"
          type="email"
          name="email"
          autoComplete="email"
          placeholder={t("emailPlaceholder")}
        />
      </Field>
      {/* Login: the password is entered on Keycloak's page, so no field here (decisions.md). */}
      {login ? null : (
        <Field label={t("password")}>
          <Input
            tone="card"
            type="password"
            name="password"
            autoComplete="new-password"
            placeholder={t("passwordPlaceholder")}
          />
        </Field>
      )}
      {login ? (
        <Link
          href={routes.forgotPassword}
          className="text-14 text-accent flex min-h-11 items-center self-end"
        >
          {t("forgot")}
        </Link>
      ) : null}
      <Button type="submit" size="xl" className="w-full py-[14px]">
        {login ? t("loginCta") : t("registerCta")}
      </Button>
      <div className="text-13 text-subtle flex items-center gap-3">
        <span aria-hidden="true" className="bg-line h-px flex-1" />
        {t("or")}
        <span aria-hidden="true" className="bg-line h-px flex-1" />
      </div>
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          formAction={identityProviderAction.bind(null, "github")}
          className={IDP_BUTTON}
        >
          {t("github")}
        </button>
        <button
          type="submit"
          formAction={identityProviderAction.bind(null, "telegram")}
          className={IDP_BUTTON}
        >
          {t("telegram")}
        </button>
      </div>
    </form>
  );
}
